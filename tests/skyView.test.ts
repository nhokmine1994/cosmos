import { PerspectiveCamera, Vector3 } from 'three'
import { afterEach, describe, expect, it } from 'vitest'
import { SkyCameraModel, SKY_MAX_ALT } from '@/engine/camera/SkyCameraModel'
import { SkyGaze } from '@/engine/camera/SkyGaze'
import { SurfaceCameraModel } from '@/engine/camera/SurfaceCameraModel'
import type { FrameInput } from '@/engine/camera/InputController'
import type { ViewInfo } from '@/engine/camera/FreeCameraModel'
import { displayRadius, limitingMagnitude, moonLight } from '@/features/sky-view/view/skyLight'
import { teffFromBv } from '@/features/sky-view/view/SkyView'
import { useSkyStore } from '@/stores/useSkyStore'
import { watchSky } from '@/app/sky'
import { useAppStore } from '@/stores/useAppStore'

const view = { heightPx: 900, responsiveness: 1 } as ViewInfo
const input = (over: Partial<FrameInput> = {}) =>
  ({
    rotateX: 0,
    rotateY: 0,
    panX: 0,
    panY: 0,
    wheel: 0,
    keys: new Set<string>(),
    pressed: new Set<string>(),
    ...over,
  }) as FrameInput

function settle(cam: SkyCameraModel, first: Partial<FrameInput> = {}) {
  cam.update(input(first), 1 / 60, view)
  for (let i = 0; i < 200; i++) cam.update(input(), 1 / 60, view)
}

/** Đứng yên nhìn một hướng. */
function facing(az: number, alt: number) {
  const cam = new SkyCameraModel()
  cam.start({ az, alt }, { az, alt }, 60, 60)
  return cam
}

describe('SkyCameraModel', () => {
  it('nhìn đúng hướng: Bắc = −z, Đông = +x, thiên đỉnh = +y', () => {
    const forward = (az: number, alt: number) =>
      new Vector3(0, 0, -1).applyQuaternion(facing(az, alt).quaternion)
    expect(forward(0, 0).distanceTo(new Vector3(0, 0, -1))).toBeLessThan(1e-6)
    expect(forward(90, 0).distanceTo(new Vector3(1, 0, 0))).toBeLessThan(1e-6)
    expect(forward(123, 90).distanceTo(new Vector3(0, 1, 0))).toBeLessThan(1e-6)
  })

  it('kéo trời xuống thì ngửa lên, dừng ở thiên đỉnh', () => {
    const cam = facing(0, 20)
    settle(cam, { rotateY: 5000 })
    expect(cam.look.alt).toBeCloseTo(SKY_MAX_ALT, 3)
  })

  it('kéo trời sang trái thì quay sang phải, đi được trọn vòng', () => {
    const cam = facing(350, 0)
    settle(cam, { rotateX: -300 })
    expect(cam.look.az).toBeGreaterThan(5)
    expect(cam.look.az).toBeLessThan(40)
  })

  it('nghiêng (kéo phải, hai ngón) cùng chiều với camera mặt đất: kéo lên thì ngửa lên', () => {
    const cam = facing(0, 20)
    settle(cam, { panY: -40, panX: 40 })
    expect(cam.look.alt).toBeCloseTo(30, 3)
    expect(cam.look.az).toBeCloseTo(10, 3)
  })

  it('chân trời luôn thẳng ở mọi hướng', () => {
    for (const alt of [-35, 0, 45, 89])
      for (const az of [0, 77, 200, 359])
        expect(new Vector3(1, 0, 0).applyQuaternion(facing(az, alt).quaternion).y).toBeCloseTo(0, 6)
  })

  it('phóng to có giới hạn và R trả về mức thường', () => {
    const cam = facing(10, 60)
    settle(cam, { wheel: -1e5 })
    expect(cam.fov).toBeCloseTo(2, 3)
    settle(cam, { pressed: new Set(['KeyR']) })
    expect(cam.fov).toBeCloseTo(60, 2)
    expect(cam.look.alt).toBeCloseTo(20, 2)
  })
})

describe('ngửa lên từ mặt đất', () => {
  const HANOI = { lat: 21.03, lon: 105.85, range: 0.002, heading: 40, tilt: 65 }
  const canvas = new PerspectiveCamera(60, 16 / 9)
  const groundView = { ...view, fovRad: Math.PI / 3 } as ViewInfo

  function stand(start = HANOI) {
    const surface = new SurfaceCameraModel(() => 0)
    surface.goTo(start, 0)
    const gaze = new SkyGaze(surface)
    const run = (over: Partial<FrameInput> = {}, frames = 1) => {
      for (let i = 0; i < frames; i++)
        surface.update(gaze.steer(input(over), 1 / 60, groundView, 60, canvas), 1 / 60, groundView)
    }
    /** Góc ngẩng đang nhìn, dù đang ở phần đất hay phần trời. */
    const alt = () => (gaze.active ? gaze.camera.now.alt : surface.now.tilt - 90)
    run({}, 60)
    return { surface, gaze, run, alt }
  }
  afterEach(() => useSkyStore.getState().leave())

  it('kéo phải / hai ngón lên liền một mạch: qua chân trời, không giật, đứng yên một chỗ', () => {
    const { surface, gaze, run, alt } = stand()
    let last = alt()
    for (let i = 0; i < 150; i++) {
      run({ panY: i < 90 ? -3 : 0 })
      expect(alt()).toBeGreaterThanOrEqual(last - 1e-6)
      expect(alt() - last).toBeLessThan(2)
      last = alt()
    }
    expect(gaze.active && useSkyStore.getState().active).toBe(true)
    expect(alt()).toBeGreaterThan(30)
    expect(surface.now.lat).toBeCloseTo(HANOI.lat, 6)
    expect(surface.now.lon).toBeCloseTo(HANOI.lon, 6)
    for (let i = 0; i < 180; i++) {
      run({ panY: i < 100 ? 3 : 0 })
      expect(alt()).toBeLessThanOrEqual(last + 1e-6)
      expect(last - alt()).toBeLessThan(2)
      last = alt()
    }
    expect(gaze.active || useSkyStore.getState().active).toBe(false)
    expect(surface.now.lat).toBeCloseTo(HANOI.lat, 6)
    expect(surface.now.heading).toBeCloseTo(HANOI.heading, 1)
    expect(surface.now.range).toBeCloseTo(HANOI.range, 6)
  })

  it('kéo bắt đầu ở phần trời thì nắm bầu trời; ở mặt đất thì di chuyển như cũ', () => {
    const sky = stand()
    const top = { x: 0, y: 0.98 }
    sky.run({ dragStart: top, rotateY: 6 }, 110)
    expect(sky.gaze.active).toBe(true)
    expect(sky.surface.now.lat).toBeCloseTo(HANOI.lat, 6)
    // Cùng cú kéo đó đi ngược lại: về mặt đất mà không quay sang kéo mặt đất.
    sky.run({ dragStart: top, rotateY: -6 }, 160)
    expect(sky.gaze.active).toBe(false)
    expect(sky.surface.now.lat).toBeCloseTo(HANOI.lat, 6)

    const land = stand()
    land.run({ dragStart: { x: 0, y: -0.4 }, rotateY: 6 }, 110)
    expect(land.gaze.active).toBe(false)
    expect(land.surface.now.lat).toBeGreaterThan(HANOI.lat)
  })

  it('giữ Q đi thẳng lên trời, giữ E đi xuống lại', () => {
    const { gaze, run, alt } = stand()
    run({ keys: new Set(['KeyQ']) }, 70)
    expect(gaze.active).toBe(true)
    expect(alt()).toBeGreaterThan(10)
    run({ keys: new Set(['KeyE']) }, 90)
    expect(gaze.active).toBe(false)
  })

  it('ESC cúi về đúng góc nhìn trước khi ngửa lên', () => {
    const { surface, gaze, run } = stand()
    run({ panY: -10, panX: 5 }, 40)
    expect(gaze.back).toMatchObject({ tilt: 65, heading: 40 })
    gaze.leave()
    run({}, 400)
    expect(gaze.active).toBe(false)
    expect(surface.now.tilt).toBeCloseTo(65, 1)
    expect(surface.now.heading).toBeCloseTo(40, 1)
    expect(surface.now.range).toBeCloseTo(HANOI.range, 6)
  })

  it('ESC về được cả góc nghiêng lớn nhất', () => {
    const { surface, gaze, run } = stand({ ...HANOI, tilt: 82 })
    run({ panY: -10 }, 20)
    expect(gaze.active).toBe(true)
    gaze.leave()
    run({}, 400)
    expect(gaze.active).toBe(false)
    expect(surface.now.tilt).toBeCloseTo(82, 1)
  })

  it('ở cao thì không ngửa lên được; hơi cao thì vừa ngửa vừa hạ xuống', () => {
    const far = stand({ ...HANOI, range: 0.3, tilt: 40 })
    far.run({ panY: -10 }, 60)
    expect(far.gaze.active).toBe(false)
    const high = stand({ ...HANOI, range: 0.05 })
    high.run({ panY: -10 }, 60)
    high.run({}, 200)
    expect(high.gaze.active).toBe(true)
    expect(high.surface.now.range).toBeLessThan(0.009)
    high.gaze.leave()
    high.run({}, 400)
    expect(high.surface.now.range).toBeCloseTo(0.05, 3)
  })
})

describe('ánh sáng bầu trời', () => {
  it('càng sáng càng ít sao', () => {
    let last = Infinity
    for (const alt of [-40, -18, -12, -6, 0, 8, 60]) {
      const limit = limitingMagnitude(alt, 0)
      expect(limit).toBeLessThanOrEqual(last)
      last = limit
    }
    expect(limitingMagnitude(-30, 0)).toBe(6.5)
    // Ban ngày Sao Kim (−4,5) cũng không hiện.
    expect(limitingMagnitude(30, 0)).toBeLessThan(-5)
    expect(limitingMagnitude(-30, moonLight(1, 60))).toBeLessThan(6)
    expect(moonLight(1, -10)).toBe(0)
  })

  it('đĩa phóng to, trừ khi Mặt Trời và Mặt Trăng ở gần nhau', () => {
    expect(displayRadius(0.0046, 0.001, 17, 90)).toBeCloseTo(0.017)
    expect(displayRadius(0.0046, 0.001, 17, 0.1)).toBeCloseTo(0.0046)
    expect(displayRadius(0.0046, 0.0001, 17, 90)).toBeCloseTo(0.0046)
  })

  it('màu sao: B−V của Mặt Trời ≈ 5.800 K, Vega ≈ 10.000 K', () => {
    expect(Math.abs(teffFromBv(0.65) - 5778)).toBeLessThan(150)
    expect(teffFromBv(0)).toBeGreaterThan(9500)
  })
})

describe('tốc độ thời gian khi nhìn trời', () => {
  const rate = () => useAppStore.getState().settings.timeScale
  const set = (timeScale: number) => useAppStore.getState().updateSettings({ timeScale })
  afterEach(() => {
    useSkyStore.getState().leave()
    set(1)
  })

  it('tua nhanh thì về tốc độ thật khi vào, trả lại khi thoát', () => {
    const stop = watchSky()
    set(86_400)
    useSkyStore.getState().enter({ lat: 21, lon: 105.8 })
    expect(rate()).toBe(1)
    useSkyStore.getState().leave()
    expect(rate()).toBe(86_400)
    stop()
  })

  it('người dùng tự đổi tốc độ thì giữ nguyên lựa chọn đó', () => {
    const stop = watchSky()
    set(86_400)
    useSkyStore.getState().enter({ lat: 21, lon: 105.8 })
    set(60)
    useSkyStore.getState().leave()
    expect(rate()).toBe(60)
    stop()
  })
})
