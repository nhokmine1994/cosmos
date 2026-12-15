/** Thông số điều khiển camera. Đơn vị khoảng cách = đơn vị cảnh (100 ly). */
export const CAMERA_CONFIG = {
  /** Tốc độ bay cơ bản (đv/s) khi ở sát/bên trong thiên hà. */
  minSpeed: 6,
  /** Tốc độ bay theo khoảng cách tới thiên hà: speed = max(minSpeed, d · speedPerDistance). */
  speedPerDistance: 0.9,
  /** Hệ số tốc độ khi giữ Shift. */
  boostFactor: 5,
  /** Mỗi "nấc" con lăn (deltaY = 100) di chuyển tỉ lệ này của khoảng cách tới thiên hà. */
  wheelStepFraction: 0.22,
  /** Bước con lăn tối thiểu (đv) khi đã ở trong đĩa. */
  wheelMinStep: 1.5,
  /** Độ nhạy xoay (rad / px). */
  rotateSpeed: 0.0032,
  /** Khoảng cách tham chiếu tối thiểu khi quy đổi pan px → đv (ở trong đĩa). */
  panMinDistance: 12,
} as const

/** Ranh giới thiên hà để tính tốc độ theo khoảng cách. */
export interface GalaxyBounds {
  /** Bán kính đĩa. */
  radius: number
  /** Nửa độ dày đĩa. */
  halfThickness: number
}
