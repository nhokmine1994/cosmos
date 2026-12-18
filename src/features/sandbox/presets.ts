import { t } from '@/i18n'
import { circularSpeed, toCenterOfMass, type Body } from './physics'

export interface SandboxPreset {
  id: string
  label: () => string
  description: () => string
  bodies: () => Body[]
  /** Bước tích phân cố định. */
  dt: number
  softening: number
  /** Bán kính vùng nhìn mặc định (đơn vị mô phỏng). */
  view: number
  /** Đơn vị thời gian mô phỏng mỗi giây thực ở tốc độ 1×. */
  timeScale: number
}

/** Số ngẫu nhiên có hạt giống — kịch bản giống nhau mỗi lần mở. */
function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let r = Math.imul(a ^ (a >>> 15), 1 | a)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** Vật thể quay tròn quanh (cx, cy) có khối lượng M, cộng vận tốc nền (bvx, bvy). */
function orbiter(
  M: number,
  r: number,
  angle: number,
  m: number,
  cx = 0,
  cy = 0,
  bvx = 0,
  bvy = 0,
  direction = 1,
): Body {
  const v = circularSpeed(M, r) * direction
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
    vx: bvx - v * Math.sin(angle),
    vy: bvy + v * Math.cos(angle),
    m,
  }
}

function solar(): Body[] {
  const M = 1000
  const radii = [18, 30, 45, 64, 88, 112]
  const masses = [0.05, 0.3, 0.4, 0.1, 3, 1.5]
  return toCenterOfMass([
    { x: 0, y: 0, vx: 0, vy: 0, m: M },
    ...radii.map((r, i) => orbiter(M, r, i * 2.1, masses[i])),
  ])
}

function binary(): Body[] {
  const m = 500
  const d = 20
  const v = Math.sqrt((m * (d / 2)) / (d * d))
  const out: Body[] = [
    { x: -d / 2, y: 0, vx: 0, vy: -v, m },
    { x: d / 2, y: 0, vx: 0, vy: v, m },
  ]
  for (const [i, r] of [55, 75, 100].entries()) out.push(orbiter(2 * m, r, i * 2.3, 0.2))
  return toCenterOfMass(out)
}

/** Quỹ đạo hình số 8 của ba vật bằng nhau (Chenciner & Montgomery 2000), phóng to. */
function figureEight(): Body[] {
  const L = 30
  const M = 1000
  const k = Math.sqrt(M / L)
  const x1 = 0.97000436
  const y1 = -0.24308753
  const vx3 = -0.93240737
  const vy3 = -0.86473146
  return [
    { x: x1 * L, y: y1 * L, vx: (-vx3 / 2) * k, vy: (-vy3 / 2) * k, m: M },
    { x: -x1 * L, y: -y1 * L, vx: (-vx3 / 2) * k, vy: (-vy3 / 2) * k, m: M },
    { x: 0, y: 0, vx: vx3 * k, vy: vy3 * k, m: M },
  ]
}

function cluster(): Body[] {
  const rand = rng(42)
  const n = 200
  const out: Body[] = [{ x: 0, y: 0, vx: 0, vy: 0, m: 300 }]
  const masses: number[] = []
  const radii: number[] = []
  for (let i = 0; i < n; i++) {
    masses.push(1 + rand() * 4)
    radii.push(8 + Math.sqrt(rand()) * 70)
  }
  const total = masses.reduce((a, b) => a + b, 0)
  for (let i = 0; i < n; i++) {
    const r = radii[i]
    // Khối lượng bên trong r (xấp xỉ phân bố đều theo diện tích) + lõi.
    const inside = 300 + total * Math.min(1, (r / 78) ** 2)
    const b = orbiter(inside, r, rand() * Math.PI * 2, masses[i])
    b.vx = b.vx * 0.85 + (rand() - 0.5) * 1.2
    b.vy = b.vy * 0.85 + (rand() - 0.5) * 1.2
    out.push(b)
  }
  return toCenterOfMass(out)
}

function collision(): Body[] {
  const rand = rng(7)
  const core = 600
  const out: Body[] = []
  const disk = (cx: number, cy: number, bvx: number, bvy: number, dir: number) => {
    out.push({ x: cx, y: cy, vx: bvx, vy: bvy, m: core })
    for (let i = 0; i < 120; i++) {
      const r = 7 + Math.sqrt(rand()) * 30
      out.push(orbiter(core, r, rand() * Math.PI * 2, 0.05, cx, cy, bvx, bvy, dir))
    }
  }
  disk(-70, -22, 2.6, 0.6, 1)
  disk(70, 22, -2.6, -0.6, -1)
  return toCenterOfMass(out)
}

export const SANDBOX_PRESETS: readonly SandboxPreset[] = [
  {
    id: 'solar',
    label: () => t('Hệ hành tinh', 'Planetary system'),
    description: () =>
      t(
        'Một ngôi sao và sáu hành tinh quỹ đạo tròn.',
        'One star and six planets on circular orbits.',
      ),
    bodies: solar,
    dt: 0.02,
    softening: 0.05,
    view: 130,
    timeScale: 8,
  },
  {
    id: 'binary',
    label: () => t('Sao đôi', 'Binary star'),
    description: () =>
      t(
        'Hai sao quay quanh nhau, ba hành tinh quanh cả hai.',
        'Two stars orbiting each other, three circumbinary planets.',
      ),
    bodies: binary,
    dt: 0.01,
    softening: 0.05,
    view: 120,
    timeScale: 6,
  },
  {
    id: 'figure8',
    label: () => t('Ba vật hình số 8', 'Figure-eight three-body'),
    description: () =>
      t(
        'Ba khối lượng bằng nhau đuổi nhau trên một quỹ đạo hình số 8.',
        'Three equal masses chasing each other along a figure-eight.',
      ),
    bodies: figureEight,
    dt: 0.005,
    softening: 0.01,
    view: 45,
    timeScale: 4,
  },
  {
    id: 'cluster',
    label: () => t('Cụm sao quay', 'Rotating cluster'),
    description: () =>
      t('200 ngôi sao quay quanh một lõi nặng.', '200 stars orbiting a heavy core.'),
    bodies: cluster,
    dt: 0.02,
    softening: 1.5,
    view: 100,
    timeScale: 6,
  },
  {
    id: 'collision',
    label: () => t('Hai thiên hà va nhau', 'Galaxy collision'),
    description: () =>
      t(
        'Hai đĩa 120 sao lướt qua nhau, tạo đuôi thuỷ triều.',
        'Two 120-star discs fly past each other and grow tidal tails.',
      ),
    bodies: collision,
    dt: 0.02,
    softening: 1,
    view: 140,
    timeScale: 6,
  },
]

export function getPreset(id: string): SandboxPreset {
  return SANDBOX_PRESETS.find((p) => p.id === id) ?? SANDBOX_PRESETS[0]
}
