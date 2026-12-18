import { getCameraRig, type CameraPose } from '@/engine/camera'
import { focusFlightSeconds, selectObject } from '@/features/objects'
import { t } from '@/i18n'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'
import { getGaiaStar } from './model'

/**
 * Khoảng cách nhìn khi Focus sao lân cận (đv cảnh = 3 ly): đủ gần để tách khỏi các sao bên cạnh,
 * và luôn xa Mặt Trời hơn ngưỡng tự vào Hệ Mặt Trời (0,5 ly) — sao gần nhất cách 4,2 ly.
 */
export const NEARBY_FOCUS_UNITS = 0.03

/** Bay tới sao Gaia có tên (bật lại lớp nếu đang tắt). Trả về false nếu id không phải sao Gaia. */
export function focusGaiaStar(id: string): boolean {
  const s = getGaiaStar(id)
  const rig = getCameraRig()
  if (!s) return false
  if (!rig) return true
  const app = useAppStore.getState()
  if (!app.settings.layers.nearbyStars) {
    app.setLayer('nearbyStars', true)
    useUiStore
      .getState()
      .notify(
        t('Đã bật lớp "Sao lân cận (Gaia)".', 'Turned on the "Nearby stars (Gaia)" layer.'),
        'layer',
      )
  }
  selectObject(id)
  const from = rig.getPose().position
  const [px, py, pz] = s.position
  let dx = from[0] - px
  let dy = from[1] - py
  let dz = from[2] - pz
  let len = Math.hypot(dx, dy, dz)
  if (len < 1e-9) {
    ;[dx, dy, dz] = [0, 0.45, 0.89]
    len = 1
  }
  const d = NEARBY_FOCUS_UNITS
  const pose: CameraPose = {
    position: [px + (dx / len) * d, py + (dy / len) * d, pz + (dz / len) * d],
    target: [px, py, pz],
  }
  const seconds = app.settings.reducedMotion ? 0 : focusFlightSeconds(len, d)
  app.setCameraMode('orbit')
  rig.flyTo(pose, seconds)
  return true
}
