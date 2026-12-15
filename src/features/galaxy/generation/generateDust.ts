import type { GalaxyConfig } from './galaxyConfig'
import { createRng, exponential, gaussian } from './random'
import { armOffset, diskHalfThickness, spiralAngle } from './spiral'
import { allocSprites, type SpriteField } from './sprites'

/**
 * Bụi tối dọc mép trong (lõm) của các nhánh xoắn, cộng một ít bụi rải trong đĩa.
 * Bụi mỏng hơn đĩa sao nên nằm sát mặt phẳng thiên hà.
 */
export function generateDust(cfg: GalaxyConfig, count = 3600): SpriteField {
  const rng = createRng(cfg.seed ^ 0xd057)
  const s = allocSprites(count)
  const nArm = Math.round(count * 0.82)

  for (let i = 0; i < count; i++) {
    let r: number
    let theta: number
    if (i < nArm) {
      r = cfg.bulgeRadius * 0.8 + exponential(rng, cfg.scaleLength * 1.2, cfg.radius * 0.9)
      const arm = Math.floor(rng() * cfg.armCount)
      const spread = cfg.armSpread * 0.45 * (0.4 + 0.6 * (r / cfg.radius))
      // Lệch về phía mép trong của nhánh (góc nhỏ hơn) như các dải bụi thật.
      theta = armOffset(arm, cfg) + spiralAngle(r, cfg) - 0.16 + gaussian(rng) * spread
    } else {
      r = cfg.bulgeRadius * 0.6 + exponential(rng, cfg.scaleLength, cfg.radius * 0.8)
      theta = rng() * Math.PI * 2
    }
    s.offsets[i * 3] = Math.cos(theta) * r
    s.offsets[i * 3 + 1] = gaussian(rng) * diskHalfThickness(r, cfg) * 0.3
    s.offsets[i * 3 + 2] = Math.sin(theta) * r

    // Màu nâu đỏ rất tối (bụi hấp thụ, hơi tán xạ đỏ).
    const k = 0.5 + rng() * 0.5
    s.colors[i * 3] = 0.05 * k
    s.colors[i * 3 + 1] = 0.032 * k
    s.colors[i * 3 + 2] = 0.022 * k
    s.scales[i] = (10 + rng() * 22) * (0.6 + 0.6 * (r / cfg.radius))
    s.alphas[i] = (i < nArm ? 0.5 : 0.3) * (0.6 + rng() * 0.4)
    s.rotations[i] = rng() * Math.PI * 2
    s.cells[i] = Math.floor(rng() * 4)
  }
  return s
}
