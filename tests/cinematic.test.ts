import { describe, expect, it } from 'vitest'
import { hasCameraInterrupt } from '@/engine/camera/CameraController'
import { CINEMATIC_STOPS, wrapStopIndex } from '@/engine/camera/cinematicTour'
import { useAppStore } from '@/stores/useAppStore'
import { useCinematicStore } from '@/stores/useCinematicStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'

describe('Cinematic Mode tour & store', () => {
  it('defines a valid multi-scale tour covering both galaxy and solar system', () => {
    expect(CINEMATIC_STOPS.length).toBeGreaterThanOrEqual(5)
    expect(CINEMATIC_STOPS.some((s) => s.destination.kind === 'galaxy')).toBe(true)
    expect(CINEMATIC_STOPS.some((s) => s.destination.kind === 'system')).toBe(true)
    for (const s of CINEMATIC_STOPS) {
      expect(s.dwellSeconds).toBeGreaterThan(0)
      expect(s.driftSpeed).toBeGreaterThan(0)
    }
  })

  it('wraps stop indices cleanly in both directions', () => {
    expect(wrapStopIndex(-1, 7)).toBe(6)
    expect(wrapStopIndex(7, 7)).toBe(0)
    expect(wrapStopIndex(9, 7)).toBe(2)
  })

  it('start closes panels, clears selection, sets cameraMode=cinematic; stop restores orbit', () => {
    useUiStore.getState().togglePanel('settings')
    useSelectionStore.getState().select('sun')

    useCinematicStore.getState().start()
    expect(useCinematicStore.getState().active).toBe(true)
    expect(useAppStore.getState().cameraMode).toBe('cinematic')
    expect(useUiStore.getState().openPanel).toBeNull()
    expect(useSelectionStore.getState().selectedId).toBeNull()

    useCinematicStore.getState().nextStop()
    expect(useCinematicStore.getState().stopIndex).toBe(1)
    useCinematicStore.getState().prevStop()
    expect(useCinematicStore.getState().stopIndex).toBe(0)

    useCinematicStore.getState().togglePause()
    expect(useCinematicStore.getState().paused).toBe(true)

    useCinematicStore.getState().stop()
    expect(useCinematicStore.getState().active).toBe(false)
    expect(useCinematicStore.getState().paused).toBe(false)
    expect(useAppStore.getState().cameraMode).toBe('orbit')
  })

  it('ignores UI-only keys (V, H, Space, Tab) when checking cinematic camera interrupt', () => {
    const base = {
      rotateX: 0,
      rotateY: 0,
      panX: 0,
      panY: 0,
      wheel: 0,
      keys: new Set<string>(),
      pressed: new Set<string>(),
    }
    expect(hasCameraInterrupt({ ...base, pressed: new Set(['KeyV']) })).toBe(false)
    expect(hasCameraInterrupt({ ...base, pressed: new Set(['KeyH']) })).toBe(false)
    expect(hasCameraInterrupt({ ...base, pressed: new Set(['Space', 'Tab', 'Enter']) })).toBe(false)
    expect(hasCameraInterrupt({ ...base, pressed: new Set(['KeyW']) })).toBe(true)
    expect(hasCameraInterrupt({ ...base, pressed: new Set(['ArrowLeft']) })).toBe(true)
    expect(hasCameraInterrupt({ ...base, rotateX: 4 })).toBe(true)
    expect(hasCameraInterrupt({ ...base, wheel: 120 })).toBe(true)
  })
})
