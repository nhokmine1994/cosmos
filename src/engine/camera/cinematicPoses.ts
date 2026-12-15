import type { Vector3Tuple } from 'three'

/** Vị trí camera + điểm nhìn. */
export interface CameraPose {
  position: Vector3Tuple
  target: Vector3Tuple
}

/** Góc nhìn tổng thể khi bắt đầu khám phá (cũng là đích của "Về toàn cảnh"). */
export const OVERVIEW_POSE: CameraPose = {
  position: [0, 420, 640],
  target: [0, 0, 0],
}

/** Camera nền của màn hình chào: xa, nghiêng, quay rất chậm quanh tâm. */
const SPLASH = {
  radius: 1250,
  /** Góc từ trục đứng (rad): ~68°, đĩa thành hình elip dẹt. */
  phi: 1.18,
  theta0: 0.6,
  /** rad/s */
  angularSpeed: 0.018,
  /** Hạ điểm nhìn một chút để thiên hà nằm hơi cao hơn tâm màn hình (chừa chỗ cho nút). */
  targetY: -230,
}

/** Tư thế camera màn hình chào tại thời điểm `t` giây. */
export function splashPose(t: number): CameraPose {
  const theta = SPLASH.theta0 + SPLASH.angularSpeed * t
  const s = Math.sin(SPLASH.phi)
  return {
    position: [
      SPLASH.radius * s * Math.sin(theta),
      SPLASH.radius * Math.cos(SPLASH.phi),
      SPLASH.radius * s * Math.cos(theta),
    ],
    target: [0, SPLASH.targetY, 0],
  }
}
