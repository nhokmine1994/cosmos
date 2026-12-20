import { describe, expect, it } from 'vitest'
import { generateBackground } from '@/features/galaxy/generation'

describe('bầu trời sao nền', () => {
  it('phủ kín cả mặt cầu, nửa dưới dày như nửa trên, không có mảng trống', () => {
    const f = generateBackground()
    // 8 dải cao độ × 16 múi, mọi ô cùng diện tích.
    const cells = new Array<number>(128).fill(0)
    for (let i = 0; i < f.count; i++) {
      const [x, y, z] = f.directions.subarray(i * 3, i * 3 + 3)
      const band = Math.min(7, Math.floor(((y + 1) / 2) * 8))
      const slice = Math.min(15, Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * 16))
      cells[band * 16 + slice]++
    }
    const mean = f.count / cells.length
    expect(Math.min(...cells)).toBeGreaterThan(mean * 0.6)
    const below = cells.slice(0, 64).reduce((a, b) => a + b, 0)
    expect(below / f.count).toBeCloseTo(0.5, 1)
  })
})
