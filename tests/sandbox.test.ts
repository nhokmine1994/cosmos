import { describe, expect, it } from 'vitest'
import {
  addBody,
  circularSpeed,
  createState,
  MAX_BODIES,
  momentum,
  step,
  toCenterOfMass,
  totalEnergy,
} from '@/features/sandbox/physics'
import { SandboxEngine } from '@/features/sandbox/engine'
import { SANDBOX_PRESETS } from '@/features/sandbox/presets'

function twoBody() {
  const M = 1
  const m = 0.001
  const r = 1
  const v = circularSpeed(M + m, r)
  return toCenterOfMass([
    { x: 0, y: 0, vx: 0, vy: 0, m: M },
    { x: r, y: 0, vx: 0, vy: v, m },
  ])
}

describe('n-body leapfrog', () => {
  it('bảo toàn năng lượng hệ 2 vật sau 1 quỹ đạo (< 0,1%) và quay về điểm đầu', () => {
    const bodies = twoBody()
    const s = createState(bodies, 0.0001)
    const period = 2 * Math.PI * Math.sqrt(1 / 1.001)
    const steps = 2000
    const e0 = totalEnergy(s)
    const x0 = s.x[1]
    const y0 = s.y[1]
    for (let i = 0; i < steps; i++) step(s, period / steps)
    expect(Math.abs((totalEnergy(s) - e0) / e0)).toBeLessThan(1e-3)
    expect(Math.hypot(s.x[1] - x0, s.y[1] - y0)).toBeLessThan(0.01)
  })

  it('bảo toàn động lượng (hệ nhiều vật)', () => {
    const s = createState(SANDBOX_PRESETS.find((p) => p.id === 'cluster')!.bodies(), 1.5)
    const [px0, py0] = momentum(s)
    for (let i = 0; i < 200; i++) step(s, 0.02)
    const [px, py] = momentum(s)
    expect(Math.abs(px - px0)).toBeLessThan(1e-9)
    expect(Math.abs(py - py0)).toBeLessThan(1e-9)
  })

  it('giới hạn MAX_BODIES và bỏ dữ liệu sai', () => {
    const s = createState([])
    for (let i = 0; i < MAX_BODIES + 5; i++) addBody(s, { x: i, y: 0, vx: 0, vy: 0, m: 1 })
    expect(s.n).toBe(MAX_BODIES)
    const t = createState([])
    expect(addBody(t, { x: NaN, y: 0, vx: 0, vy: 0, m: 1 })).toBe(false)
    expect(addBody(t, { x: 0, y: 0, vx: 0, vy: 0, m: 0 })).toBe(false)
  })

  it('mọi kịch bản mẫu hợp lệ, ổn định ngắn hạn', () => {
    for (const p of SANDBOX_PRESETS) {
      const s = createState(p.bodies(), p.softening)
      expect(s.n).toBeGreaterThan(1)
      expect(s.n).toBeLessThanOrEqual(MAX_BODIES)
      const e0 = totalEnergy(s)
      for (let i = 0; i < 100; i++) step(s, p.dt)
      expect(Math.abs((totalEnergy(s) - e0) / e0), p.id).toBeLessThan(0.01)
    }
  })
})

describe('SandboxEngine', () => {
  it('chạy theo đồng hồ thực, tạm dừng, thêm vật thể', () => {
    const e = new SandboxEngine()
    e.handle({ type: 'load', bodies: twoBody(), dt: 0.01, softening: 0.001, timeScale: 1 })
    expect(e.advance(0.1)).toBe(0) // chưa chạy
    e.handle({ type: 'run', running: true })
    expect(e.advance(0.1)).toBe(10)
    e.handle({ type: 'speed', value: 2 })
    expect(e.advance(0.1)).toBe(20)
    e.handle({ type: 'add', body: { x: 5, y: 5, vx: 0, vy: 0, m: 0.1 } })
    const f = e.frame()
    expect(f.n).toBe(3)
    expect(f.x).toHaveLength(3)
    expect(f.drift).toBe(0)
  })
})
