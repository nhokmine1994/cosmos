import type { GalaxyConfig } from './galaxyConfig'
import { createRng, exponential, gaussian, type Rng } from './random'
import { armOffset, diskHalfThickness, spiralAngle } from './spiral'
import { pickClass, type Region } from './starTypes'

/** Dữ liệu sao dạng mảng phẳng, đưa thẳng vào BufferGeometry. */
export interface StarField {
  count: number
  /** xyz × count. Mặt phẳng đĩa là XZ, trục quay là Y. */
  positions: Float32Array
  /** rgb × count. */
  colors: Float32Array
  /** Hệ số kích thước × count. */
  sizes: Float32Array
}

export type Vec3 = [number, number, number]

export function sampleBulge(rng: Rng, cfg: GalaxyConfig, out: Vec3) {
  // Phân phối chuẩn 3D, bán kính được nén mũ để lõi đặc ở giữa.
  const s = cfg.bulgeRadius * 0.45
  out[0] = gaussian(rng) * s
  out[1] = gaussian(rng) * s * cfg.bulgeFlatten
  out[2] = gaussian(rng) * s
  // Kéo dài thành dạng thanh (bar) nhẹ dọc trục X.
  out[0] *= 1.35
}

export function sampleArm(rng: Rng, cfg: GalaxyConfig, out: Vec3) {
  const r = cfg.bulgeRadius * 0.5 + exponential(rng, cfg.scaleLength, cfg.radius)
  const arm = Math.floor(rng() * cfg.armCount)
  // Nhánh rộng dần ra ngoài; độ lệch lấy theo phân bố chuẩn để mép nhánh mờ dần.
  const spread = cfg.armSpread * (0.35 + 0.65 * (r / cfg.radius))
  const theta = armOffset(arm, cfg) + spiralAngle(r, cfg) + gaussian(rng) * spread
  const rr = r + gaussian(rng) * r * 0.06
  out[0] = Math.cos(theta) * rr
  out[2] = Math.sin(theta) * rr
  out[1] = gaussian(rng) * diskHalfThickness(r, cfg) * 0.8
}

export function sampleDisk(rng: Rng, cfg: GalaxyConfig, out: Vec3) {
  const r = exponential(rng, cfg.scaleLength * 1.1, cfg.radius * 1.05)
  const theta = rng() * Math.PI * 2
  out[0] = Math.cos(theta) * r
  out[2] = Math.sin(theta) * r
  out[1] = gaussian(rng) * diskHalfThickness(r, cfg)
}

const GOLDEN_FRACTION = 0.6180339887498949

/** Sinh toàn bộ sao của thiên hà: bulge + nhánh xoắn + đĩa nền. Hàm thuần, không phụ thuộc three.js. */
export function generateStars(cfg: GalaxyConfig): StarField {
  const { starCount: n } = cfg
  const rng = createRng(cfg.seed)
  const positions = new Float32Array(n * 3)
  const colors = new Float32Array(n * 3)
  const sizes = new Float32Array(n)

  const bulgeEnd = cfg.mix.bulge
  const armsEnd = cfg.mix.bulge + cfg.mix.arms
  const p: Vec3 = [0, 0, 0]

  for (let i = 0; i < n; i++) {
    // Chọn vùng theo dãy chênh lệch thấp (golden ratio) thay vì theo khối liên tiếp: mọi đoạn đầu
    // [0, k) đều có đúng tỉ lệ bulge/nhánh/đĩa → có thể vẽ ít sao hơn bằng drawRange mà vẫn đều.
    const u = (i * GOLDEN_FRACTION) % 1
    let region: Region
    if (u < bulgeEnd) {
      region = 'bulge'
      sampleBulge(rng, cfg, p)
    } else if (u < armsEnd) {
      region = 'arms'
      sampleArm(rng, cfg, p)
    } else {
      region = 'disk'
      sampleDisk(rng, cfg, p)
    }

    const cls = pickClass(region, rng())
    // Biến thiên độ sáng nhỏ giữa các sao cùng lớp để tránh nhìn "đều tăm tắp".
    const jitter = 0.85 + rng() * 0.3

    positions[i * 3] = p[0]
    positions[i * 3 + 1] = p[1]
    positions[i * 3 + 2] = p[2]
    colors[i * 3] = cls.color[0] * jitter
    colors[i * 3 + 1] = cls.color[1] * jitter
    colors[i * 3 + 2] = cls.color[2] * jitter
    sizes[i] = cls.size * (0.7 + rng() * 0.6)
  }

  return { count: n, positions, colors, sizes }
}
