import { getCameraRig } from '@/engine/camera'
import { selectObject } from '@/features/objects/objectActions'
import { eclipticToScene } from '@/features/solar-system/ephemeris/frames'
import { useAppStore } from '@/stores/useAppStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { getExoPlanet, getExoSystem, type ExoSystem } from './model'

/** Góc nhìn toàn hệ: cao bao nhiêu độ so với mặt phẳng quỹ đạo. */
const OVERVIEW_ELEVATION = (40 * Math.PI) / 180
const FLIGHT_SECONDS = 3

/** Khoảng cách (AU) nhìn trọn quỹ đạo ngoài cùng, kể cả trên màn hình dọc. */
export function exoOverviewAu(system: ExoSystem): number {
  const outer = Math.max(...system.planets.map((p) => p.aAu * (1 + (p.e ?? 0))))
  const portrait = typeof window !== 'undefined' && window.innerWidth < window.innerHeight
  return outer * (portrait ? 4.6 : 2.6)
}

/**
 * Vị trí camera nhìn toàn hệ: chếch 40° phía trên mặt phẳng quỹ đạo, nằm trong mặt phẳng chứa trục
 * đứng của cảnh để quỹ đạo hiện ngang trên màn hình.
 */
export function exoOverviewPosition(system: ExoSystem): [number, number, number] {
  const n = eclipticToScene([0, 0, 1])
  const up = [0 - n[1] * n[0], 1 - n[1] * n[1], 0 - n[1] * n[2]]
  const len = Math.hypot(...up)
  const d = exoOverviewAu(system)
  const s = Math.sin(OVERVIEW_ELEVATION) * d
  const c = (-Math.cos(OVERVIEW_ELEVATION) * d) / len
  return [n[0] * s + up[0] * c, n[1] * s + up[1] * c, n[2] * s + up[2] * c]
}

const isSmallScreen = () =>
  typeof window !== 'undefined' && (window.innerWidth < 640 || window.innerHeight < 480)

/** Đang ở trong hệ của sao `hostId`? */
export function insideExoSystem(hostId: string): boolean {
  const app = useAppStore.getState()
  return app.viewMode === 'solar-system' && app.systemHost === hostId
}

/** Bay vào một hệ, dừng ở góc nhìn thấy trọn các quỹ đạo. */
export function enterExoSystem(hostId: string) {
  const system = getExoSystem(hostId)
  const rig = getCameraRig()
  if (!system || !rig) return
  selectObject(hostId)
  // Màn hình nhỏ: bảng thông tin che mất hệ → thu gọn, chạm vào tên để mở.
  if (isSmallScreen()) useSelectionStore.getState().setInspectorCollapsed(true)
  const app = useAppStore.getState()
  app.setCameraMode('orbit')
  rig.setView(
    {
      scale: 'system',
      host: system.id,
      anchor: system.id,
      position: exoOverviewPosition(system),
      target: [0, 0, 0],
    },
    app.settings.reducedMotion ? 0 : FLIGHT_SECONDS,
  )
}

/**
 * Focus sao có hành tinh hoặc hành tinh của nó. Sao: ngoài hệ thì vào hệ, trong hệ thì tới sát sao.
 * Trả về false nếu `id` không thuộc các hệ này.
 */
export function focusExo(id: string): boolean {
  const planet = getExoPlanet(id)
  if (!planet && !getExoSystem(id)) return false
  if (!planet && !insideExoSystem(id)) {
    enterExoSystem(id)
    return true
  }
  selectObject(id)
  getCameraRig()?.focusSystemBody(id)
  return true
}
