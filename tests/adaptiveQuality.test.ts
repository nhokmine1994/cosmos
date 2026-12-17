import { describe, expect, it } from 'vitest'
import { AdaptiveQualityController } from '@/engine/quality/AdaptiveQualityController'
import { QUALITY_STEPS } from '@/engine/quality/qualitySteps'

/** Chạy `seconds` giây ở tốc độ `fps` đều đặn. */
function step(ctrl: AdaptiveQualityController, seconds: number, fps: number, probe?: () => number) {
  const dt = 1 / fps
  const frames = Math.ceil(seconds * fps)
  for (let i = 0; i < frames; i++) ctrl.update(dt, probe)
}

describe('QUALITY_STEPS', () => {
  it('monotonically reduces resolution, lowResScale, and bloomMaxLevels across levels', () => {
    for (let i = 1; i < QUALITY_STEPS.length; i++) {
      const prev = QUALITY_STEPS[i - 1]
      const curr = QUALITY_STEPS[i]
      expect(curr.resolutionScale).toBeLessThanOrEqual(prev.resolutionScale)
      expect(curr.lowResScale).toBeLessThanOrEqual(prev.lowResScale)
      expect(curr.bloomMaxLevels).toBeLessThanOrEqual(prev.bloomMaxLevels)
    }
    expect(QUALITY_STEPS[0].detail).toBe('full')
    expect(QUALITY_STEPS[QUALITY_STEPS.length - 1].detail).toBe('reduced')
    expect(QUALITY_STEPS[QUALITY_STEPS.length - 1].bloomMaxLevels).toBe(0)
  })
})

describe('AdaptiveQualityController', () => {
  it('ignores low FPS during warmup period', () => {
    const ctrl = new AdaptiveQualityController({ warmupSeconds: 2 })
    step(ctrl, 1.9, 30, () => 28)
    expect(ctrl.level).toBe(0)
  })

  it('drops levels step-by-step when GPU is genuinely overloaded', () => {
    const ctrl = new AdaptiveQualityController({
      warmupSeconds: 0.5,
      windowSeconds: 0.5,
      lowWindowsToDrop: 2,
    })
    step(ctrl, 0.6, 60)
    expect(ctrl.level).toBe(0)

    // 35 FPS (~28.6 ms/frame) với GPU tốn 22 ms (> 60% khoảng frame và >= 12 ms) → quá tải thật.
    step(ctrl, 1.2, 35, () => 22)
    expect(ctrl.level).toBe(1)

    step(ctrl, 1.6, 35, () => 22)
    expect(ctrl.level).toBe(2)

    // Chạy thêm đủ lâu để hạ tới bậc cuối, không vượt quá maxLevel.
    step(ctrl, 8, 30, () => 28)
    expect(ctrl.level).toBe(ctrl.maxLevel)
  })

  it('does NOT drop when FPS is capped by browser (low FPS but cheap GPU frame cost)', () => {
    const ctrl = new AdaptiveQualityController({
      warmupSeconds: 0.5,
      windowSeconds: 0.5,
      lowWindowsToDrop: 2,
    })
    step(ctrl, 0.6, 60)
    // Trình duyệt khoá 30 FPS (tiết kiệm pin / tab nền), nhưng GPU chỉ tốn 2 ms/frame.
    step(ctrl, 5, 30, () => 2)
    expect(ctrl.level).toBe(0)
  })

  it('recovers upward after sustained stable FPS and backs off when an upgrade fails', () => {
    const ctrl = new AdaptiveQualityController({
      warmupSeconds: 0,
      windowSeconds: 0.5,
      lowWindowsToDrop: 2,
      upgradeHoldSeconds: 4,
      maxUpgradeHoldSeconds: 32,
    })
    // Hạ xuống bậc 1.
    step(ctrl, 1.2, 35, () => 22)
    expect(ctrl.level).toBe(1)

    // Ổn định ở 60 FPS trong 4.6 s (0.5 s settle + 4 s hold) → nâng lại bậc 0.
    step(ctrl, 4.7, 60)
    expect(ctrl.level).toBe(0)

    // Ngay lập tức tụt lại bậc 1 (trong khoảng upgradeHold → lần nâng thất bại, hold nhân đôi thành 8 s).
    step(ctrl, 1.7, 35, () => 22)
    expect(ctrl.level).toBe(1)

    // Ổn định 5 s (< 8 s) → chưa được nâng lại.
    step(ctrl, 5.2, 60)
    expect(ctrl.level).toBe(1)

    // Ổn định thêm 4 s (tổng > 8 s) → nâng lại bậc 0.
    step(ctrl, 4.0, 60)
    expect(ctrl.level).toBe(0)
  })

  it('discards abnormal hitch frames (> maxFrameSeconds) without false drops', () => {
    const ctrl = new AdaptiveQualityController({
      warmupSeconds: 0,
      windowSeconds: 0.5,
      maxFrameSeconds: 0.1,
    })
    for (let i = 0; i < 20; i++) ctrl.update(0.25, () => 30)
    expect(ctrl.level).toBe(0)
  })
})
