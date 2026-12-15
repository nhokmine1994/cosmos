/**
 * Thông số hình học của thiên hà. Đơn vị: 1 đơn vị cảnh = 100 năm ánh sáng
 * (bán kính đĩa 500 ≈ 50.000 ly, gần đúng dải Ngân Hà).
 */
export interface GalaxyConfig {
  seed: number
  starCount: number
  /** Số nhánh xoắn (2–4). */
  armCount: number
  /** Bán kính ngoài của đĩa. */
  radius: number
  /** Thang chiều dài của phân bố mật độ mũ theo bán kính. */
  scaleLength: number
  /** Bán kính lõi phình (bulge). */
  bulgeRadius: number
  /** Tỉ lệ dẹt của bulge theo trục đứng (y). */
  bulgeFlatten: number
  /** Nửa độ dày đĩa (σ của phân bố chuẩn theo trục y) ở gần tâm. */
  diskThickness: number
  /** Độ xoắn: tan(góc nghiêng) của xoắn logarit. Nhỏ → xoắn chặt. */
  armPitch: number
  /** Độ rộng nhánh (σ góc, radian) ở bán kính lớn. */
  armSpread: number
  /** Tỉ lệ sao thuộc bulge / nhánh / đĩa nền (tổng = 1). */
  mix: { bulge: number; arms: number; disk: number }
}

export const DEFAULT_GALAXY: GalaxyConfig = {
  seed: 1337,
  starCount: 260_000,
  armCount: 4,
  radius: 500,
  scaleLength: 150,
  bulgeRadius: 55,
  bulgeFlatten: 0.6,
  diskThickness: 7,
  armPitch: 0.3,
  armSpread: 0.32,
  mix: { bulge: 0.17, arms: 0.55, disk: 0.28 },
}

/** Số sao theo mức chất lượng (mức thấp nhất vẫn đạt mốc nghiệm thu 200k). */
/** Số sao tối thiểu khi tự hạ chất lượng (yêu cầu nghiệm thu ≥ 200k). */
export const MIN_STAR_COUNT = 200_000

export const STAR_COUNT_BY_QUALITY = { low: 200_000, medium: 230_000, high: 260_000 } as const
