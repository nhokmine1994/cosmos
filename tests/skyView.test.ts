import { Vector3 } from 'three'
import { afterEach, describe, expect, it } from 'vitest'
import { SkyCameraModel, SKY_MAX_ALT, SKY_MIN_ALT } from '@/engine/camera/SkyCameraModel'
import type { FrameInput } from '@/engine/camera/InputController'
import type { ViewInfo } from '@/engine/camera/FreeCameraModel'
import {
  displayRadius,
  groundLook,
  limitingMagnitude,
  moonLight,
} from '@/features/sky-view/view/skyLight'
import { teffFromBv } from '@/features/sky-view/view/SkyView'
import { DEFAULT_SKY_PLACE, useSkyStore } from '@/stores/useSkyStore'
import { watchSkyRate } from '@/app/sky'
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

describe('SkyCameraModel', () => {
  it('nhìn đúng hướng: Bắc = −z, Đông = +x, thiên đỉnh = +y', () => {
    const cam = new SkyCameraModel()
    const forward = () => new Vector3(0, 0, -1).applyQuaternion(cam.quaternion)
    cam.start({ az: 0, alt: 0 }, 60)
    expect(forward().distanceTo(new Vector3(0, 0, -1))).toBeLessThan(1e-6)
    cam.start({ az: 90, alt: 0 }, 60)
    expect(forward().distanceTo(new Vector3(1, 0, 0))).toBeLessThan(1e-6)
    cam.start({ az: 123, alt: 90 }, 60)
    expect(forward().distanceTo(new Vector3(0, 1, 0))).toBeLessThan(1e-6)
  })

  it('kéo xuống thì ngửa lên, dừng ở thiên đỉnh; kéo lên dừng ở giới hạn cúi', () => {
    const cam = new SkyCameraModel()
    cam.start({ az: 0, alt: 20 }, 60)
    settle(cam, { rotateY: 5000 })
    expect(cam.look.alt).toBeCloseTo(SKY_MAX_ALT, 3)
    settle(cam, { rotateY: -9000 })
    expect(cam.look.alt).toBeCloseTo(SKY_MIN_ALT, 3)
  })

  it('kéo sang trái thì quay sang phải, đi được trọn vòng', () => {
    const cam = new SkyCameraModel()
    cam.start({ az: 350, alt: 0 }, 60)
    settle(cam, { rotateX: -300 })
    expect(cam.look.az).toBeGreaterThan(5)
    expect(cam.look.az).toBeLessThan(40)
  })

  it('chân trời luôn thẳng ở mọi hướng', () => {
    const cam = new SkyCameraModel()
    for (const alt of [-35, 0, 45, 89])
      for (const az of [0, 77, 200, 359]) {
        cam.start({ az, alt }, 60)
        expect(new Vector3(1, 0, 0).applyQuaternion(cam.quaternion).y).toBeCloseTo(0, 6)
      }
  })

  it('phóng to có giới hạn và R trả về ban đầu', () => {
    const cam = new SkyCameraModel()
    cam.start({ az: 10, alt: 20 }, 60)
    settle(cam, { wheel: -1e5 })
    expect(cam.fov).toBeCloseTo(2, 3)
    settle(cam, { pressed: new Set(['KeyR']) })
    expect(cam.fov).toBeCloseTo(60, 2)
    expect(cam.look.alt).toBeCloseTo(20, 3)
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

  it('biển thì phẳng và xanh, đất liền giữ sắc của ảnh', () => {
    expect(groundLook([0.02, 0.05, 0.15]).ocean).toBe(true)
    expect(groundLook([0.4, 0.3, 0.2]).ocean).toBe(false)
    expect(groundLook(null).ocean).toBe(false)
  })

  it('màu sao: B−V của Mặt Trời ≈ 5.800 K, Vega ≈ 10.000 K', () => {
    expect(Math.abs(teffFromBv(0.65) - 5778)).toBeLessThan(150)
    expect(teffFromBv(0)).toBeGreaterThan(9500)
  })
})

describe('tốc độ thời gian khi ngắm trời', () => {
  const rate = () => useAppStore.getState().settings.timeScale
  const set = (timeScale: number) => useAppStore.getState().updateSettings({ timeScale })
  afterEach(() => {
    useSkyStore.getState().leave()
    set(1)
  })

  it('tua nhanh thì về tốc độ thật khi vào, trả lại khi thoát', () => {
    const stop = watchSkyRate()
    set(86_400)
    useSkyStore.getState().enter(DEFAULT_SKY_PLACE)
    expect(rate()).toBe(1)
    useSkyStore.getState().leave()
    expect(rate()).toBe(86_400)
    stop()
  })

  it('người dùng tự đổi tốc độ thì giữ nguyên lựa chọn đó', () => {
    const stop = watchSkyRate()
    set(86_400)
    useSkyStore.getState().enter(DEFAULT_SKY_PLACE)
    set(60)
    useSkyStore.getState().leave()
    expect(rate()).toBe(60)
    stop()
  })
})
