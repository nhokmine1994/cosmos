import type { Vector3Tuple } from 'three'
import type { CameraPose } from './cinematicPoses'
import type { SurfaceView } from './SurfaceCameraModel'

/** API điều khiển camera từ ngoài (UI, dev tools, sau này: "bay tới đối tượng"). */
type Vec3 = [number, number, number]

/**
 * Góc nhìn lưu được (autosave, góc nhìn đã đặt tên, xuất JSON):
 * - galaxy: đơn vị cảnh thiên hà; `mode` Orbit/Free;
 * - system: AU, tương đối với thiên thể neo (`anchor`) → khôi phục đúng dù thời gian khác;
 *   `host` = sao chủ của hệ (không có = Mặt Trời);
 *   `surface` = góc nhìn mặt đất gắn với thiên thể neo (có thì thay cho position/target).
 */
export type CameraView =
  | { scale: 'galaxy'; mode: 'orbit' | 'free'; position: Vec3; target: Vec3 }
  | {
      scale: 'system'
      host?: string
      anchor: string
      position: Vec3
      target: Vec3
      surface?: SurfaceView
    }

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
   * Bay tới một thiên thể của một hệ sao rồi quay quanh nó (bám theo khi nó chuyển động).
   * Đang ở thang thiên hà / hệ khác thì bay tới sao chủ của nó, vào hệ, rồi bay tiếp.
   */
  focusSystemBody: (id: string, distanceAu?: number) => void
  /** Thang đo hiện tại. */
  scale: () => 'galaxy' | 'system'
  /** Góc nhìn hiện tại (đang bay thì là điểm đến). */
  getView: () => CameraView
  /** Đặt góc nhìn: `seconds` 0 = tức thì, > 0 = bay (tự vào/ra Hệ Mặt Trời khi cần). */
  setView: (view: CameraView, seconds?: number) => void
  /** Đang ở chế độ mặt đất: nghiêng camera (độ) hoặc quay về hướng Bắc, nhìn thẳng xuống. */
  setSurfaceTilt: (tilt: number) => void
  resetSurfaceNorth: () => void
}

let current: CameraRigApi | null = null

export function registerCameraRig(api: CameraRigApi | null) {
  current = api
}

export function getCameraRig(): CameraRigApi | null {
  return current
}
