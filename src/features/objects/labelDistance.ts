/** Khoảng cách (đv cảnh) dưới đó nhãn của đối tượng hiện ra: đối tượng nổi bật thấy từ xa hơn. */
export function labelDistance(prominence: number): number {
  return 25 + 260 * prominence * prominence
}
