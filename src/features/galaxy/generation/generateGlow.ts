import type { GalaxyConfig } from './galaxyConfig'
import { sampleArm, sampleBulge, sampleDisk, type Vec3 } from './generateStars'
import { createRng } from './random'
import { allocSprites, type SpriteField } from './sprites'

/**
 * Ánh sáng khuếch tán của vô số sao không phân giải được: sprite lớn, cộng sáng, rất nhạt,
 * lấy mẫu từ cùng phân bố với sao. Làm nền để dải bụi tối có thứ mà che.
 */
export function generateGlow(cfg: GalaxyConfig, count = 2600): SpriteField {
  const rng = createRng(cfg.seed ^ 0x6104)
  const s = allocSprites(count)
  const p: Vec3 = [0, 0, 0]
  const nBulge = Math.round(count * 0.08)
  const nArm = Math.round(count * 0.62)

  for (let i = 0; i < count; i++) {
    let blue: number
    if (i < nBulge) {
      sampleBulge(rng, cfg, p)
      blue = 0
    } else if (i < nBulge + nArm) {
      sampleArm(rng, cfg, p)
      blue = 0.7
    } else {
      sampleDisk(rng, cfg, p)
      blue = 0.25
    }
    s.offsets[i * 3] = p[0]
    s.offsets[i * 3 + 1] = p[1] * 0.5
    s.offsets[i * 3 + 2] = p[2]
    const r = Math.hypot(p[0], p[2]) / cfg.radius
    // Trong: vàng ấm, ngoài nhánh: trắng xanh.
    const b = Math.min(1, blue * (0.4 + r))
    s.colors[i * 3] = 1.0 - 0.35 * b
    s.colors[i * 3 + 1] = 0.82 - 0.02 * b
    s.colors[i * 3 + 2] = 0.6 + 0.4 * b
    s.scales[i] = (14 + rng() * 18) * (0.7 + r)
    s.alphas[i] = (0.05 + rng() * 0.04) * Math.max(0.15, 1 - r * 0.9)
    s.rotations[i] = rng() * Math.PI * 2
    s.cells[i] = Math.floor(rng() * 4)
  }
  return s
}
