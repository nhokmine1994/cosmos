import type { CameraView } from '@/engine/camera'
import { CATALOG, formatLightYears, SUN_POSITION } from '@/features/objects'
import { objectName } from './objectInfo'

/** 1 đơn vị cảnh = 100 năm ánh sáng. */
const LY_PER_UNIT = 100
/** Điểm nhìn cách một thiên thể dưới khoảng này (đv) thì coi là đang nhìn nó. */
const NEAR_OBJECT_UNITS = 0.02
/** Camera xa điểm nhìn hơn 10.000 ly → góc nhìn toàn cảnh, không "quanh" thiên thể nào. */
const OVERVIEW_UNITS = 100

const dist = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/** Thiên thể danh mục mà góc nhìn thiên hà đang hướng vào (nếu có). */
function galaxySubject(view: Extract<CameraView, { scale: 'galaxy' }>): string | undefined {
  let best: { name: string; d: number } | undefined
  for (const o of CATALOG) {
    const d = dist(view.target, o.position)
    if (d < NEAR_OBJECT_UNITS && (!best || d < best.d)) best = { name: o.name, d }
  }
  return best?.name
}

/** Tên gợi ý cho góc nhìn mới. */
export function suggestViewName(view: CameraView): string {
  if (view.scale === 'system') return `Quanh ${objectName(view.anchor) ?? view.anchor}`
  if (dist(view.position, view.target) > OVERVIEW_UNITS) return 'Toàn cảnh thiên hà'
  const subject = galaxySubject(view)
  return subject ? `Quanh ${subject}` : 'Góc nhìn thiên hà'
}

/** Mô tả ngắn: nơi, kèm thời điểm (góc nhìn trong hệ phụ thuộc ngày). */
export function describeView(view: CameraView, simTimeMs: number): string {
  if (view.scale === 'system') {
    const day = new Date(simTimeMs).toLocaleDateString('vi-VN', { timeZone: 'UTC' })
    const host =
      view.host && view.host !== 'sun'
        ? `Hệ ${objectName(view.host) ?? 'sao tự tạo'}`
        : 'Hệ Mặt Trời'
    return `${host} · ${objectName(view.anchor) ?? view.anchor} · ${day}`
  }
  return `Thiên hà · cách Mặt Trời ${formatLightYears(dist(view.position, SUN_POSITION) * LY_PER_UNIT)}`
}
