import { Quaternion, Vector3 } from 'three'
import { getCameraRig, getSystemNavigator, type CameraView } from '@/engine/camera'
import { useLocationStore, type MyLocation } from '@/stores/useLocationStore'

/** Góc nhìn cách vị trí người dùng dưới mức này (km) coi như tiết lộ vị trí đó. */
export const PRIVATE_RADIUS_KM = 150

const RAD = Math.PI / 180

/** Khoảng cách theo mặt đất giữa hai điểm (km). */
export function groundDistanceKm(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
): number {
  const dLat = ((b.lat - a.lat) * RAD) / 2
  const dLon = ((b.lon - a.lon) * RAD) / 2
  const h =
    Math.sin(dLat) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Điểm mặt đất nằm ngay dưới camera của một góc nhìn quanh Trái Đất. */
function pointBelow(view: Extract<CameraView, { scale: 'system' }>) {
  const body = getSystemNavigator()?.surface('earth')
  if (!body) return null
  const q = new Quaternion()
  body.frame(q)
  const d = new Vector3(...view.position).applyQuaternion(q.invert()).normalize()
  return { lat: Math.asin(Math.max(-1, Math.min(1, d.y))) / RAD, lon: Math.atan2(-d.z, d.x) / RAD }
}

/** Góc nhìn này có cho biết người dùng ở đâu không (không xác định được thì coi là có). */
export function revealsLocation(view: CameraView, me: MyLocation | null): boolean {
  if (!me || view.scale !== 'system' || view.anchor !== 'earth') return false
  if (view.surface && groundDistanceKm(view.surface, me) < PRIVATE_RADIUS_KM) return true
  const below = pointBelow(view)
  return !below || groundDistanceKm(below, me) < PRIVATE_RADIUS_KM
}

/**
 * Góc nhìn được phép lưu / xuất: nếu đang ở gần vị trí của người dùng thì thay bằng góc nhìn Trái
 * Đất chung chung, không mang toạ độ. Mọi nơi ghi góc nhìn ra ngoài bộ nhớ phải đi qua hàm này.
 */
export function storableView(): { view: CameraView; masked: boolean } | null {
  const rig = getCameraRig()
  if (!rig) return null
  const view = rig.getView()
  if (!revealsLocation(view, useLocationStore.getState().location)) return { view, masked: false }
  const d = getSystemNavigator()?.focusDistance('earth') ?? 0.05
  return {
    view: {
      scale: 'system',
      anchor: 'earth',
      position: [0, 0.45 * d, 0.89 * d],
      target: [0, 0, 0],
    },
    masked: true,
  }
}
