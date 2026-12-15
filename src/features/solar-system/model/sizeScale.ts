/**
 * Thang kích thước hiển thị. Ở thang thật, hành tinh chỉ là một điểm khi nhìn cả hệ; thang phóng đại
 * nén kích thước (căn bậc hai theo bán kính) và khoảng cách vệ tinh (logarit) để thấy được hình dạng
 * mà vệ tinh vẫn nằm ngoài hành tinh, đúng thứ tự. Vị trí hành tinh luôn là vị trí thật.
 */

/** Bán kính hiển thị của Trái Đất ở thang phóng đại (AU) — các hành tinh khác tỉ lệ √R. */
export const EXAGGERATED_EARTH_RADIUS_AU = 0.012
/** Bán kính hiển thị của Mặt Trời ở thang phóng đại (AU), nhỏ hơn quỹ đạo Sao Thuỷ nhiều. */
export const EXAGGERATED_SUN_RADIUS_AU = 0.05
const EARTH_RADIUS_KM = 6371

/** Nội suy theo logarit: hai thang chênh nhau hàng trăm lần nên chuyển đổi trông đều. */
export function logLerp(a: number, b: number, t: number): number {
  return Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * t)
}

/** Bán kính hiển thị (AU) của hành tinh ở thang phóng đại. */
export function exaggeratedPlanetRadius(radiusKm: number): number {
  return EXAGGERATED_EARTH_RADIUS_AU * Math.sqrt(radiusKm / EARTH_RADIUS_KM)
}

/**
 * Khoảng cách hiển thị của vệ tinh (theo bán kính hiển thị của hành tinh mẹ), từ tỉ số thật
 * a / R_mẹ: tăng đơn điệu, luôn > 1,6 R (ngoài cả vành Sao Thổ ở 2,4 R với a/R ≥ 4).
 */
export function exaggeratedMoonDistanceFactor(trueRatio: number): number {
  return 1.6 + 1.2 * Math.log2(Math.max(trueRatio, 1))
}
