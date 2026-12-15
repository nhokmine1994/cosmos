/** PRNG có seed (mulberry32): cùng seed → cùng thiên hà ở mọi lần tải. */
export type Rng = () => number

export function createRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Phân phối chuẩn N(0, 1) theo Box–Muller. */
export function gaussian(rng: Rng): number {
  let u = 0
  while (u === 0) u = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
}

/** Phân phối mũ với thang `scale`, cắt ở `max` (lấy mẫu lại nếu vượt). */
export function exponential(rng: Rng, scale: number, max: number): number {
  for (let i = 0; i < 16; i++) {
    const v = -Math.log(1 - rng()) * scale
    if (v <= max) return v
  }
  return rng() * max
}
