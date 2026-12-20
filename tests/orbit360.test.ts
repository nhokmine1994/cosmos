import { PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { ViewInfo } from '@/engine/camera/FreeCameraModel'
import type { FrameInput } from '@/engine/camera/InputController'
import { OrbitCameraModel, SIDE_PHI } from '@/engine/camera/OrbitCameraModel'

const VIEW: ViewInfo = { fovRad: Math.PI / 3, heightPx: 1080, responsiveness: 1 }
const CENTER = new Vector3(0, 0, 0)

const input = (patch: Partial<FrameInput> = {}): FrameInput => ({
  rotateX: 0,
  rotateY: 0,
  panX: 0,
  panY: 0,
  wheel: 0,
  keys: new Set(),
  pressed: new Set(),
  ...patch,
})

function make(position: [number, number, number] = [0, 300, 400]) {
  const orbit = new OrbitCameraModel({ minRadius: 1, maxDistance: 2000, maxTargetDistance: 500 })
  const cam = new PerspectiveCamera(60, 16 / 9, 0.1, 1e5)
  cam.position.set(...position)
  cam.lookAt(CENTER)
  orbit.syncFrom(cam, CENTER)
  orbit.update(input(), 10, VIEW)
  orbit.applyTo(cam)
  return { orbit, cam }
}

/** Chạy `frames` frame; trả về bước quay lớn nhất giữa hai frame và dải cao độ đã đi qua. */
function run(m: ReturnType<typeof make>, frames: number, patch: Partial<FrameInput>) {
  const prev = new Quaternion()
  let maxStep = 0
  let minY = 1
  let maxY = -1
  let maxRoll = 0
  for (let i = 0; i < frames; i++) {
    prev.copy(m.cam.quaternion)
    m.orbit.update(input(patch), 1 / 60, VIEW)
    m.orbit.applyTo(m.cam)
    maxStep = Math.max(maxStep, prev.angleTo(m.cam.quaternion))
    const y = m.cam.position.y / m.cam.position.length()
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
    maxRoll = Math.max(maxRoll, Math.abs(right(m.cam).y))
  }
  return { maxStep, minY, maxY, maxRoll }
}
const right = (c: PerspectiveCamera) => new Vector3(1, 0, 0).applyQuaternion(c.quaternion)
const up = (c: PerspectiveCamera) => new Vector3(0, 1, 0).applyQuaternion(c.quaternion)
const looksAtCenter = (c: PerspectiveCamera) =>
  new Vector3(0, 0, -1).applyQuaternion(c.quaternion).dot(c.position.clone().normalize())

describe('OrbitCameraModel 360°', () => {
  it.each([12, -12])(
    'kéo dọc đi trọn nhiều vòng qua cả hai cực, không giật (%i px/frame)',
    (dy) => {
      const m = make()
      const r = run(m, 600, { rotateY: dy })
      expect(r.maxY).toBeGreaterThan(0.999)
      expect(r.minY).toBeLessThan(-0.999)
      expect(r.maxStep).toBeLessThan(12 * 0.0032 * 1.01)
      expect(r.maxRoll).toBeLessThan(1e-6)
      expect(looksAtCenter(m.cam)).toBeCloseTo(-1, 9)
    },
  )

  it('phím Q/E cũng đi qua cực', () => {
    const r = run(make(), 60 * 8, { keys: new Set(['KeyQ']) })
    expect(r.maxY).toBeGreaterThan(0.999)
    expect(r.minY).toBeLessThan(-0.999)
  })

  it('ngay trên cực kéo ngang vẫn dời được camera (không khoá gimbal)', () => {
    const m = make([0, 400, 0.001])
    const before = m.cam.position.clone()
    const r = run(m, 30, { rotateX: 10 })
    expect(before.angleTo(m.cam.position)).toBeGreaterThan(0.5)
    expect(r.maxStep).toBeLessThan(10 * 0.0032 * 2.6)
  })

  it('kéo ngang cùng chiều tay cả khi đang lộn ngược', () => {
    for (const flips of [0, 1]) {
      const m = make([0, 100, 400])
      if (flips) while (up(m.cam).y > -0.9) run(m, 1, { rotateY: 12 })
      run(m, 120, {})
      const r0 = right(m.cam)
      const p0 = m.cam.position.clone()
      run(m, 5, { rotateX: 10 })
      // Kéo sang phải → camera sang trái màn hình → cảnh đi theo tay sang phải.
      expect(m.cam.position.clone().sub(p0).dot(r0)).toBeLessThan(0)
    }
  })

  it('xa cực: kéo ngang giữ chân trời thẳng và độ cao như cũ', () => {
    const m = make()
    const y = m.cam.position.y
    const r = run(m, 300, { rotateX: 9 })
    expect(r.maxRoll).toBeLessThan(1e-6)
    expect(m.cam.position.y).toBeCloseTo(y, 4)
  })

  it('kéo lung tung quanh cực: liên tục, rồi chân trời tự thẳng dần khi kéo ra xa', () => {
    const m = make([30, 390, 20])
    let worst = 0
    for (let i = 0; i < 400; i++)
      worst = Math.max(
        worst,
        run(m, 1, { rotateX: 14 * Math.cos(i / 25), rotateY: 14 * Math.sin(i / 25) }).maxStep,
      )
    expect(worst).toBeLessThan(0.15)
    while (Math.abs(m.cam.position.y) > 200) run(m, 1, { rotateY: 6 })
    run(m, 400, { rotateX: 8 })
    expect(Math.abs(right(m.cam).y)).toBeLessThan(0.02)
  })

  it('không kéo thì không tự xoay, dù chân trời đang nghiêng', () => {
    const m = make([0, 400, 0.001])
    run(m, 30, { rotateX: 14 })
    run(m, 200, {})
    expect(run(m, 300, {}).maxStep).toBeLessThan(1e-6)
  })

  it('kết quả không phụ thuộc FPS', () => {
    const a = make()
    const b = make()
    a.orbit.update(input({ rotateX: 300, rotateY: -500 }), 1, VIEW)
    b.orbit.update(input({ rotateX: 300, rotateY: -500 }), 0, VIEW)
    for (let i = 0; i < 144; i++) b.orbit.update(input(), 1 / 144, VIEW)
    expect(a.orbit.orientation.angleTo(b.orbit.orientation)).toBeLessThan(0.05)
  })

  it('đang lộn ngược bấm Side: về đứng thẳng, mượt', () => {
    const m = make()
    while (up(m.cam).y > -0.8) run(m, 1, { rotateY: 12 })
    m.orbit.setPhiLock(SIDE_PHI)
    const r = run(m, 240, {})
    expect(r.maxStep).toBeLessThan(0.6)
    expect(m.orbit.phi).toBeCloseTo(SIDE_PHI, 4)
    expect(up(m.cam).y).toBeCloseTo(1, 4)
  })

  it('đồng bộ khi đổi thang giữ chân trời lộn ngược; mặc định thì về thẳng', () => {
    const m = make()
    while (up(m.cam).y > -0.8) run(m, 1, { rotateY: 12 })
    const other = new OrbitCameraModel({ minRadius: 1, maxDistance: 2000, maxTargetDistance: 500 })
    other.syncFrom(m.cam, CENTER, true)
    expect(other.orientation.angleTo(m.cam.quaternion)).toBeLessThan(1e-6)
    other.syncFrom(m.cam, new Vector3(5, 3, 0), true)
    expect(up(m.cam).y).toBeLessThan(0)
    expect(new Vector3(0, 1, 0).applyQuaternion(other.orientation).y).toBeLessThan(0)
    other.syncFrom(m.cam, CENTER)
    expect(new Vector3(0, 1, 0).applyQuaternion(other.orientation).y).toBeGreaterThan(0)
  })
})
