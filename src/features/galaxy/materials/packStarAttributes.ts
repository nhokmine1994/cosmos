import type { StarField } from '../generation'

/** Thang giải nén (shader nhân lại): màu tối đa ≈ 1.15, kích thước tối đa ≈ 3.4. */
export const STAR_COLOR_RANGE = 1.2
export const STAR_SIZE_RANGE = 3.5

/**
 * Gộp màu rgb + kích thước vào 4 byte Uint8 chuẩn hoá (thay cho 4 float = 16 byte).
 * Cùng vị trí float32, mỗi đỉnh còn 16 byte thay vì 28 → bớt ~43% băng thông đọc đỉnh,
 * quan trọng với GPU tích hợp dùng chung RAM. Sai số lượng tử (1/255 thang) không thấy được.
 */
export function packStarAttributes(field: StarField): Uint8Array {
  const out = new Uint8Array(field.count * 4)
  const q = (v: number, range: number) => Math.max(0, Math.min(255, Math.round((v / range) * 255)))
  for (let i = 0; i < field.count; i++) {
    out[i * 4] = q(field.colors[i * 3], STAR_COLOR_RANGE)
    out[i * 4 + 1] = q(field.colors[i * 3 + 1], STAR_COLOR_RANGE)
    out[i * 4 + 2] = q(field.colors[i * 3 + 2], STAR_COLOR_RANGE)
    out[i * 4 + 3] = q(field.sizes[i], STAR_SIZE_RANGE)
  }
  return out
}
