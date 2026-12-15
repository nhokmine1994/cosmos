import type { Vector3Tuple } from 'three'
import type { CameraPose } from './cinematicPoses'

/** API điều khiển camera từ ngoài (UI, dev tools, sau này: "bay tới đối tượng"). */
export interface CameraRigApi {
  /** Đặt tức thì vị trí camera và điểm nhìn (không quán tính). */
  setPose: (position: Vector3Tuple, target?: Vector3Tuple) => void
  /** Bay mượt tới một tư thế trong `seconds` giây. Thao tác của người dùng giữa chừng sẽ huỷ. */
  flyTo: (pose: CameraPose, seconds: number) => void
  /** Kết thúc chuyến bay đang chạy ngay lập tức, tại tư thế đích. */
  skipFlight: () => void
  /** Tư thế hiện tại trong thang thiên hà (vị trí camera và điểm nhìn ước lượng). */
  getPose: () => CameraPose
  /**
   * Bay tới một thiên thể của Hệ Mặt Trời rồi quay quanh nó (bám theo khi nó chuyển động).
   * Đang ở thang thiên hà thì bay về Mặt Trời, vào hệ, rồi bay tiếp.
   */
  focusSystemBody: (id: string, distanceAu?: number) => void
  /** Thang đo hiện tại. */
  scale: () => 'galaxy' | 'system'
}

let current: CameraRigApi | null = null

export function registerCameraRig(api: CameraRigApi | null) {
  current = api
}

export function getCameraRig(): CameraRigApi | null {
  return current
}
