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

/**
 * Hằng số damping λ (1/s) cho các chuyển động có quán tính: sau 1/λ giây còn ~37% quãng đường.
 * λ nhỏ = trôi lâu hơn. Nhân với `responsiveness` (vd. khi bật reducedMotion) để bớt quán tính.
 */
export const DAMPING = {
  /** Free: vận tốc bay tiến tới vận tốc mong muốn (tăng/giảm tốc khi nhấn/nhả phím). */
  velocity: 5,
  /** Free: hướng nhìn đuổi theo hướng mục tiêu khi kéo chuột. */
  rotation: 14,
  /** Free: con lăn / pan được "tiêu" dần. */
  pendingMove: 7,
  /** Orbit: góc quay. */
  orbitAngle: 10,
  /** Orbit: bán kính (làm mượt trong không gian log). */
  orbitRadius: 8,
  /** Orbit: điểm nhìn khi pan / về tâm. */
  orbitTarget: 6,
  /** Orbit: quay hướng nhìn về tâm sau khi chuyển từ Free. */
  refocus: 4,
} as const

/** Hệ số nhân λ khi người dùng bật giảm chuyển động. */
export const REDUCED_MOTION_RESPONSIVENESS = 3

/** Ranh giới thiên hà để tính tốc độ theo khoảng cách. */
export interface GalaxyBounds {
  /** Bán kính đĩa. */
  radius: number
  /** Nửa độ dày đĩa. */
  halfThickness: number
}
