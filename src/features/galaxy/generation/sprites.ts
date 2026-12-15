/** Dữ liệu một lớp sprite (bụi, tinh vân): mảng phẳng cho thuộc tính instanced. */
export interface SpriteField {
  count: number
  /** xyz × count */
  offsets: Float32Array
  /** rgb × count */
  colors: Float32Array
  /** Bán kính thế giới × count */
  scales: Float32Array
  /** Độ đậm × count */
  alphas: Float32Array
  /** Góc xoay (rad) × count */
  rotations: Float32Array
  /** Ô atlas 0–3 × count */
  cells: Float32Array
}

export function allocSprites(count: number): SpriteField {
  return {
    count,
    offsets: new Float32Array(count * 3),
    colors: new Float32Array(count * 3),
    scales: new Float32Array(count),
    alphas: new Float32Array(count),
    rotations: new Float32Array(count),
    cells: new Float32Array(count),
  }
}
