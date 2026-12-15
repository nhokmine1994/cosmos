import { describe, expect, it } from 'vitest'
import { rateLabel } from '@/app/rateLabel'
import { clampSimTime, RATE_PRESETS, SIM_RANGE, stepRate } from '@/engine/time/simClock'

describe('sim clock', () => {
  it('steps through the rate ladder and stops at the ends', () => {
    expect(stepRate(1, 1)).toBe(60)
    expect(stepRate(60, -1)).toBe(1)
    expect(stepRate(1, -1)).toBeNull()
    expect(stepRate(RATE_PRESETS.yearPerSecond, 1)).toBeNull()
    // Tốc độ lẻ: nhảy tới bậc gần nhất theo hướng.
    expect(stepRate(5000, 1)).toBe(RATE_PRESETS.dayPerSecond)
    expect(stepRate(5000, -1)).toBe(3600)
  })

  it('clamps to the valid data range', () => {
    expect(clampSimTime(Date.UTC(1700, 0, 1))).toBe(SIM_RANGE.min)
    expect(clampSimTime(Date.UTC(2100, 0, 1))).toBe(SIM_RANGE.max)
    const t = Date.UTC(2026, 11, 15)
    expect(clampSimTime(t)).toBe(t)
  })

  it('labels rates in Vietnamese', () => {
    expect(rateLabel(1)).toBe('Thời gian thực')
    expect(rateLabel(RATE_PRESETS.monthPerSecond)).toBe('1 tháng / giây')
    expect(rateLabel(3600)).toBe('1 giờ / giây')
  })
})
