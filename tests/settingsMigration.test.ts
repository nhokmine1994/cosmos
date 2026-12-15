// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { DEFAULT_LAYERS, migrateSettings } from '@/stores/useAppStore'

describe('migrate cài đặt v1 → v2', () => {
  it('chuyển showLabels/showGrid/showOrbits sang layers', () => {
    const out = migrateSettings(
      { settings: { quality: 'low', showLabels: false, showGrid: true, showOrbits: true } },
      1,
    ) as unknown as { settings: Record<string, unknown> }
    expect(out.settings.quality).toBe('low')
    expect(out.settings.layers).toEqual({ ...DEFAULT_LAYERS, labels: false, grid: true })
    expect(out.settings).not.toHaveProperty('showLabels')
  })
})
