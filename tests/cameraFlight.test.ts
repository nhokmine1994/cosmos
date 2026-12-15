import { describe, expect, it } from 'vitest'
import { CameraFlight, easeInOutCubic } from '@/engine/camera/cameraFlight'
import { OVERVIEW_POSE, splashPose } from '@/engine/camera/cinematicPoses'

const dist = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])

describe('CameraFlight', () => {
  it('bắt đầu đúng tư thế nguồn và kết thúc đúng tư thế đích', () => {
    const from = splashPose(3)
    const f = new CameraFlight(from, OVERVIEW_POSE, 4)
    const start = f.sample(0)
    expect(dist(start.position, from.position)).toBeLessThan(1e-6)
    expect(dist(start.target, from.target)).toBeLessThan(1e-9)
    expect(f.step(10)).toEqual(OVERVIEW_POSE)
    expect(f.done).toBe(true)
  })

  it('khoảng cách tới điểm nhìn giảm đơn điệu khi bay vào (không vọt lố)', () => {
    const f = new CameraFlight(splashPose(0), OVERVIEW_POSE, 4)
    let prev = Infinity
    for (let i = 0; i <= 100; i++) {
      const p = f.sample(i / 100)
      const r = dist(p.position, p.target)
      expect(r).toBeLessThanOrEqual(prev + 1e-9)
      prev = r
    }
  })

  it('không đi xuyên gần tâm thiên hà', () => {
    const f = new CameraFlight(splashPose(0), OVERVIEW_POSE, 4)
    for (let i = 0; i <= 100; i++) {
      expect(dist(f.sample(i / 100).position, [0, 0, 0])).toBeGreaterThan(600)
    }
  })

  it('thời lượng 0 → tới đích ngay', () => {
    const f = new CameraFlight(splashPose(0), OVERVIEW_POSE, 0)
    expect(f.step(0)).toEqual(OVERVIEW_POSE)
    expect(f.done).toBe(true)
  })

  it('góc đi đường ngắn nhất qua ±π', () => {
    const from = {
      position: [-1, 0, -100] as [number, number, number],
      target: [0, 0, 0] as [number, number, number],
    }
    const to = {
      position: [1, 0, -100] as [number, number, number],
      target: [0, 0, 0] as [number, number, number],
    }
    const mid = new CameraFlight(from, to, 1).sample(0.5)
    expect(mid.position[2]).toBeLessThan(-99)
  })

  it('ease đúng hai đầu', () => {
    expect(easeInOutCubic(0)).toBe(0)
    expect(easeInOutCubic(1)).toBe(1)
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5)
  })
})
