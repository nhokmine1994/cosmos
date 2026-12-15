import { createRng, gaussian } from './random'

/** Sao nền ở "vô cực": chỉ có hướng (vector đơn vị), màu và kích thước pixel. */
export interface BackgroundField {
  count: number
  directions: Float32Array
  colors: Float32Array
  /** Kích thước điểm theo CSS px. */
  sizes: Float32Array
}

export function generateBackground(count = 14_000, seed = 99): BackgroundField {
  const rng = createRng(seed)
  const directions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    // Hướng đều trên mặt cầu: chuẩn hoá vector Gauss 3D.
    let x = gaussian(rng)
    let y = gaussian(rng)
    let z = gaussian(rng)
    const l = Math.hypot(x, y, z) || 1
    x /= l
    y /= l
    z /= l
    directions[i * 3] = x
    directions[i * 3 + 1] = y
    directions[i * 3 + 2] = z

    // Phân bố độ sáng lệch mạnh về phía mờ (rất ít sao sáng), như bầu trời thật.
    const m = Math.pow(rng(), 3.5)
    const b = 0.18 + 0.82 * m
    const t = rng()
    const tint: [number, number, number] =
      t < 0.2 ? [0.7, 0.8, 1.0] : t < 0.75 ? [1.0, 0.97, 0.92] : [1.0, 0.8, 0.62]
    colors[i * 3] = tint[0] * b
    colors[i * 3 + 1] = tint[1] * b
    colors[i * 3 + 2] = tint[2] * b
    sizes[i] = 0.8 + 1.7 * m
  }
  return { count, directions, colors, sizes }
}
