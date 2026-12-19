/**
 * Giải mã Terrarium (Tilezen): (đỏ × 256 + lục + lam / 256) − 32768 mét.
 * Trả về km; phần dưới mực nước biển kẹp về 0 (dữ liệu gộp cả đáy đại dương, mặt biển phải phẳng).
 */
export function decodeTerrarium(rgba: Uint8ClampedArray | Uint8Array): Float32Array {
  const n = rgba.length / 4
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const m = rgba[i * 4] * 256 + rgba[i * 4 + 1] + rgba[i * 4 + 2] / 256 - 32768
    out[i] = m > 0 ? m / 1000 : 0
  }
  return out
}

/** Nội suy song tuyến tại (u, v) ∈ [0, 1] của ô; mẫu nằm ở tâm pixel. */
export function sampleHeight(data: Float32Array, size: number, u: number, v: number): number {
  const fx = Math.max(0, Math.min(size - 1, u * size - 0.5))
  const fy = Math.max(0, Math.min(size - 1, v * size - 0.5))
  const x0 = Math.floor(fx)
  const y0 = Math.floor(fy)
  const x1 = Math.min(size - 1, x0 + 1)
  const y1 = Math.min(size - 1, y0 + 1)
  const tx = fx - x0
  const ty = fy - y0
  const a = data[y0 * size + x0] * (1 - tx) + data[y0 * size + x1] * tx
  const b = data[y1 * size + x0] * (1 - tx) + data[y1 * size + x1] * tx
  return a * (1 - ty) + b * ty
}
