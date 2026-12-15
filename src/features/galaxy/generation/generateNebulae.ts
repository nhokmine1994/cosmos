import type { GalaxyConfig } from './galaxyConfig'
import { createRng, exponential, gaussian } from './random'
import { armOffset, spiralAngle } from './spiral'
import { allocSprites, type SpriteField } from './sprites'

/** Bảng màu tinh vân: phát xạ H-alpha (hồng đỏ), OIII (xanh ngọc), phản xạ (xanh lam). */
const PALETTE: readonly [number, number, number][] = [
  [1.0, 0.32, 0.45],
  [1.0, 0.45, 0.35],
  [0.3, 0.85, 0.8],
  [0.45, 0.6, 1.0],
]

export interface NebulaInfo {
  /** Tâm cụm, dùng sau này cho nhãn / chọn đối tượng. */
  center: [number, number, number]
  radius: number
}

/**
 * Vài chục tinh vân nằm trên trục các nhánh xoắn (nơi sao mới hình thành).
 * Mỗi tinh vân là một cụm sprite cùng tông màu chủ đạo, pha thêm màu phụ.
 */
export function generateNebulae(
  cfg: GalaxyConfig,
  nebulaCount = 36,
): { sprites: SpriteField; nebulae: NebulaInfo[] } {
  const rng = createRng(cfg.seed ^ 0x4eb)
  const perNebula: number[] = []
  for (let i = 0; i < nebulaCount; i++) perNebula.push(5 + Math.floor(rng() * 5))
  const total = perNebula.reduce((a, b) => a + b, 0)
  const s = allocSprites(total)
  const nebulae: NebulaInfo[] = []

  let k = 0
  for (let n = 0; n < nebulaCount; n++) {
    const r = cfg.bulgeRadius * 1.4 + exponential(rng, cfg.scaleLength * 1.4, cfg.radius * 0.85)
    const arm = Math.floor(rng() * cfg.armCount)
    const theta = armOffset(arm, cfg) + spiralAngle(r, cfg) + gaussian(rng) * 0.06
    const cx = Math.cos(theta) * r
    const cz = Math.sin(theta) * r
    const cy = gaussian(rng) * 1.5
    const size = 6 + rng() * 10
    const main = PALETTE[Math.floor(rng() * PALETTE.length)]
    nebulae.push({ center: [cx, cy, cz], radius: size * 1.5 })

    for (let j = 0; j < perNebula[n]; j++, k++) {
      s.offsets[k * 3] = cx + gaussian(rng) * size * 0.55
      s.offsets[k * 3 + 1] = cy + gaussian(rng) * size * 0.25
      s.offsets[k * 3 + 2] = cz + gaussian(rng) * size * 0.55
      // 75% màu chủ đạo, còn lại màu phụ để cụm có chiều sâu.
      const c = rng() < 0.75 ? main : PALETTE[Math.floor(rng() * PALETTE.length)]
      s.colors[k * 3] = c[0]
      s.colors[k * 3 + 1] = c[1]
      s.colors[k * 3 + 2] = c[2]
      s.scales[k] = size * (0.45 + rng() * 0.7)
      s.alphas[k] = 0.35 + rng() * 0.35
      s.rotations[k] = rng() * Math.PI * 2
      s.cells[k] = Math.floor(rng() * 4)
    }
  }
  return { sprites: s, nebulae }
}
