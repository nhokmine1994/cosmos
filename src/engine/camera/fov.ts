/** FOV dọc gốc (khung ngang / vuông). */
export const BASE_FOV_DEG = 60
/** Không mở FOV dọc quá mức này khi cầm dọc (méo phối cảnh ở mép). */
export const MAX_PORTRAIT_FOV_DEG = 95

/**
 * FOV dọc cho tỉ lệ khung `aspect` (rộng / cao): khung ngang giữ 60°; khung dọc mở FOV dọc để
 * FOV ngang không hẹp hơn khung vuông (thiên hà vừa màn hình điện thoại cầm dọc).
 */
export function fovForAspect(aspect: number): number {
  if (!(aspect > 0) || aspect >= 1) return BASE_FOV_DEG
  const half = Math.tan((BASE_FOV_DEG * Math.PI) / 360) / aspect
  return Math.min(MAX_PORTRAIT_FOV_DEG, (Math.atan(half) * 360) / Math.PI)
}
