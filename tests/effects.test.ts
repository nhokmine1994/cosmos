import { describe, expect, it } from 'vitest'
import { parseSettings } from '@/features/persistence/snapshot'
import { DEFAULT_EFFECTS, DEFAULT_SETTINGS, useAppStore } from '@/stores/useAppStore'

describe('EffectSettings & persistence', () => {
  it('defaults all visual effect groups to enabled with 100% bloom intensity', () => {
    expect(DEFAULT_EFFECTS).toEqual({
      bloom: true,
      bloomIntensity: 1,
      starGlow: true,
      cosmicDust: true,
      atmosphereGlow: true,
    })
  })

  it('toggles individual effects and resets to defaults in store', () => {
    useAppStore.getState().resetEffects()
    useAppStore.getState().setEffect('bloom', false)
    useAppStore.getState().setEffect('bloomIntensity', 0.65)
    useAppStore.getState().setEffect('cosmicDust', false)
    expect(useAppStore.getState().settings.effects).toEqual({
      bloom: false,
      bloomIntensity: 0.65,
      starGlow: true,
      cosmicDust: false,
      atmosphereGlow: true,
    })
    useAppStore.getState().resetEffects()
    expect(useAppStore.getState().settings.effects).toEqual(DEFAULT_EFFECTS)
  })

  it('fills missing effects from defaults when importing older export files', () => {
    const parsed = parseSettings({ quality: 'medium' }, DEFAULT_SETTINGS)
    expect(parsed.effects).toEqual(DEFAULT_EFFECTS)
  })

  it('parses valid effects and rejects out-of-range bloomIntensity', () => {
    const parsed = parseSettings(
      {
        effects: {
          bloom: true,
          bloomIntensity: 1.25,
          starGlow: false,
          cosmicDust: false,
          atmosphereGlow: true,
        },
      },
      DEFAULT_SETTINGS,
    )
    expect(parsed.effects).toEqual({
      bloom: true,
      bloomIntensity: 1.25,
      starGlow: false,
      cosmicDust: false,
      atmosphereGlow: true,
    })

    expect(() => parseSettings({ effects: { bloomIntensity: 3.0 } }, DEFAULT_SETTINGS)).toThrow(
      /bloomIntensity/,
    )
  })
})
