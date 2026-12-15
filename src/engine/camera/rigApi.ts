import type { Vector3Tuple } from 'three'

/** API điều khiển camera từ ngoài (dev tools, sau này: "bay tới đối tượng"). */
export interface CameraRigApi {
  /** Đặt tức thì vị trí camera và điểm nhìn (không quán tính). */
  setPose: (position: Vector3Tuple, target?: Vector3Tuple) => void
}

let current: CameraRigApi | null = null

export function registerCameraRig(api: CameraRigApi | null) {
  current = api
}

export function getCameraRig(): CameraRigApi | null {
  return current
}
