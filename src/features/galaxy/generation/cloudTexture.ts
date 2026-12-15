import { createRng } from './random'

/**
 * Sinh atlas 2×2 các "đám mây" mềm (fBm value-noise nhân falloff tròn), kênh alpha đơn (R8).
 * Hàm thuần: trả về mảng byte, phần tạo texture three.js nằm ở tầng hiển thị.
 */
export function generateCloudAtlas(cell = 128, seed = 7): { size: number; data: Uint8Array } {
  const size = cell * 2
  const data = new Uint8Array(size * size)
  const rng = createRng(seed)

  // Lưới giá trị ngẫu nhiên tuần hoàn cho value-noise.
  const G = 64
  const grid = new Float32Array(G * G)
  for (let i = 0; i < grid.length; i++) grid[i] = rng()
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const xf = smooth(x - xi)
    const yf = smooth(y - yi)
    const at = (a: number, b: number) => grid[(((b % G) + G) % G) * G + (((a % G) + G) % G)]
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * xf
    const bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * xf
    return top + (bot - top) * yf
  }

  for (let c = 0; c < 4; c++) {
    const ox = (c % 2) * cell
    const oy = Math.floor(c / 2) * cell
    const shift = c * 17.3
    for (let y = 0; y < cell; y++) {
      for (let x = 0; x < cell; x++) {
        const u = (x + 0.5) / cell - 0.5
        const v = (y + 0.5) / cell - 0.5
        let f = 0
        let amp = 0.5
        let freq = 4
        for (let o = 0; o < 5; o++) {
          f += amp * noise(u * freq + shift, v * freq - shift)
          amp *= 0.5
          freq *= 2
        }
        const r = Math.sqrt(u * u + v * v) * 2
        const fall = Math.max(0, 1 - r)
        // Falloff mềm làm khung, noise tạo vân mây bên trong.
        const val = Math.pow(fall, 1.5) * (0.2 + f * 1.25)
        data[(oy + y) * size + ox + x] = Math.min(255, Math.round(val * 255))
      }
    }
  }
  return { size, data }
}
