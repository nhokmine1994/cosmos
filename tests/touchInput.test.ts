// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  InputController,
  LONG_PRESS_MS,
  PINCH_WHEEL_PER_LN,
  TOUCH_SLOP_PX,
} from '@/engine/camera/InputController'

let el: HTMLDivElement
let input: InputController
let time = 0

function fire(type: string, id: number, x: number, y: number, pointerType = 'touch') {
  const e = new Event(type, { bubbles: true })
  Object.assign(e, { pointerId: id, clientX: x, clientY: y, pointerType, button: 0 })
  Object.defineProperty(e, 'timeStamp', { value: time })
  el.dispatchEvent(e)
}

beforeEach(() => {
  vi.useFakeTimers()
  time = 0
  el = document.createElement('div')
  document.body.append(el)
  input = new InputController()
  input.attach(el)
})

afterEach(() => {
  input.detach()
  el.remove()
  vi.useRealTimers()
})

describe('InputController touch gestures', () => {
  it('one finger drag rotates (after slop, without jump)', () => {
    fire('pointerdown', 1, 100, 100)
    fire('pointermove', 1, 100 + TOUCH_SLOP_PX + 2, 100)
    expect(input.consume().rotateX).toBe(0)
    fire('pointermove', 1, 150, 130)
    const f = input.consume()
    expect(f.rotateX).toBe(150 - (100 + TOUCH_SLOP_PX + 2))
    expect(f.rotateY).toBe(30)
    expect(f.wheel).toBe(0)
  })

  it('pinch out zooms in, pinch in zooms out, proportional to ln ratio', () => {
    fire('pointerdown', 1, 100, 200)
    fire('pointerdown', 2, 200, 200)
    // Vượt ngưỡng rồi lấy mốc.
    fire('pointermove', 2, 220, 200)
    fire('pointermove', 2, 220, 200)
    input.consume()
    // Khoảng cách 120 → 240 (mở ra 2 lần) = lại gần: wheel âm.
    fire('pointermove', 2, 340, 200)
    let f = input.consume()
    expect(f.wheel).toBeCloseTo(Math.log(120 / 240) * PINCH_WHEEL_PER_LN, 6)
    expect(f.rotateX).toBe(0)
    // Chụm lại 240 → 120: wheel dương (ra xa).
    fire('pointermove', 2, 220, 200)
    f = input.consume()
    expect(f.wheel).toBeGreaterThan(0)
  })

  it('two fingers moving together pan by midpoint delta', () => {
    fire('pointerdown', 1, 100, 100)
    fire('pointerdown', 2, 200, 100)
    fire('pointermove', 1, 100, 120)
    fire('pointermove', 2, 200, 120)
    input.consume()
    fire('pointermove', 1, 100, 160)
    fire('pointermove', 2, 200, 160)
    const f = input.consume()
    expect(f.panY).toBeCloseTo(40, 6)
    expect(Math.abs(f.wheel)).toBeLessThan(1e-6)
    expect(f.rotateX).toBe(0)
  })

  it('lifting one of two fingers continues rotating without a jump', () => {
    fire('pointerdown', 1, 100, 100)
    fire('pointerdown', 2, 200, 100)
    fire('pointermove', 2, 230, 100)
    fire('pointermove', 1, 80, 100)
    fire('pointerup', 2, 230, 100)
    input.consume()
    fire('pointermove', 1, 90, 100)
    const f = input.consume()
    expect(f.rotateX).toBe(10)
  })

  it('tap clicks with the touch flag; drag does not', () => {
    const clicks: unknown[] = []
    input.onClick = (...a) => clicks.push(a)
    fire('pointerdown', 1, 50, 60)
    fire('pointerup', 1, 52, 61)
    expect(clicks).toEqual([[52, 61, 0, true]])
    fire('pointerdown', 1, 50, 60)
    fire('pointermove', 1, 90, 60)
    fire('pointerup', 1, 90, 60)
    expect(clicks).toHaveLength(1)
  })

  it('long press opens the context menu (button 2) and suppresses the tap', () => {
    const clicks: unknown[] = []
    input.onClick = (...a) => clicks.push(a)
    fire('pointerdown', 1, 70, 80)
    vi.advanceTimersByTime(LONG_PRESS_MS + 10)
    expect(clicks).toEqual([[70, 80, 2, true]])
    fire('pointerup', 1, 70, 80)
    expect(clicks).toHaveLength(1)
  })

  it('moving cancels the long press', () => {
    const clicks: unknown[] = []
    input.onClick = (...a) => clicks.push(a)
    fire('pointerdown', 1, 70, 80)
    fire('pointermove', 1, 120, 80)
    vi.advanceTimersByTime(LONG_PRESS_MS + 10)
    expect(clicks).toHaveLength(0)
  })

  it('three-finger tap fires onMultiTap, not a click', () => {
    const taps: number[] = []
    const clicks: unknown[] = []
    input.onMultiTap = (n) => taps.push(n)
    input.onClick = (...a) => clicks.push(a)
    fire('pointerdown', 1, 10, 10)
    fire('pointerdown', 2, 60, 10)
    fire('pointerdown', 3, 110, 10)
    time = 150
    fire('pointerup', 1, 10, 10)
    fire('pointerup', 2, 60, 10)
    fire('pointerup', 3, 110, 10)
    expect(taps).toEqual([3])
    expect(clicks).toHaveLength(0)
    expect(input.touchCount).toBe(0)
  })

  it('mouse drag still rotates and clicks are not touch', () => {
    const clicks: unknown[] = []
    input.onClick = (...a) => clicks.push(a)
    fire('pointerdown', 9, 10, 10, 'mouse')
    fire('pointerup', 9, 10, 10, 'mouse')
    expect(clicks).toEqual([[10, 10, 0, false]])
  })
})

describe('responsive layout helpers', async () => {
  const { fovForAspect, BASE_FOV_DEG, MAX_PORTRAIT_FOV_DEG } = await import('@/engine/camera/fov')
  const { layoutFor } = await import('@/hooks/useLayout')
  it('keeps 60° in landscape and widens portrait so horizontal FOV ≥ square', () => {
    expect(fovForAspect(16 / 9)).toBe(BASE_FOV_DEG)
    const aspect = 0.75
    const v = fovForAspect(aspect)
    const h = (2 * Math.atan(Math.tan((v * Math.PI) / 360) * aspect) * 180) / Math.PI
    expect(h).toBeCloseTo(BASE_FOV_DEG, 6)
    expect(fovForAspect(0.3)).toBe(MAX_PORTRAIT_FOV_DEG)
  })
  it('classifies phone portrait/landscape, tablet and desktop', () => {
    expect(layoutFor(375, 812)).toBe('portrait')
    expect(layoutFor(812, 375)).toBe('landscape')
    expect(layoutFor(768, 1024)).toBe('desktop')
    expect(layoutFor(1024, 768)).toBe('desktop')
    expect(layoutFor(1920, 1080)).toBe('desktop')
  })
})
