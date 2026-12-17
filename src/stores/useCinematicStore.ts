import { create } from 'zustand'
import { CINEMATIC_STOPS, wrapStopIndex } from '@/engine/camera/cinematicTour'
import { useAppStore } from './useAppStore'
import { useSelectionStore } from './useSelectionStore'
import { useUiStore } from './useUiStore'

interface CinematicState {
  active: boolean
  paused: boolean
  stopIndex: number
  start: (stopIndex?: number) => void
  stop: () => void
  toggle: () => void
  togglePause: () => void
  nextStop: () => void
  prevStop: () => void
  goToStop: (index: number) => void
}

/** Trạng thái hành trình tự động Cinematic Mode (không lưu). */
export const useCinematicStore = create<CinematicState>()((set, get) => ({
  active: false,
  paused: false,
  stopIndex: 0,

  start: (stopIndex = 0) => {
    const idx = wrapStopIndex(stopIndex, CINEMATIC_STOPS.length)
    useUiStore.getState().closePanel()
    useSelectionStore.getState().select(null)
    useAppStore.getState().setCameraMode('cinematic')
    set({ active: true, paused: false, stopIndex: idx })
  },

  stop: () => {
    const wasActive = get().active
    if (wasActive) set({ active: false, paused: false })
    const app = useAppStore.getState()
    if (app.cameraMode === 'cinematic') app.setCameraMode('orbit')
  },

  toggle: () => {
    if (get().active) get().stop()
    else get().start()
  },

  togglePause: () => set((s) => ({ paused: !s.paused })),

  nextStop: () =>
    set((s) => ({
      stopIndex: wrapStopIndex(s.stopIndex + 1, CINEMATIC_STOPS.length),
      paused: false,
    })),

  prevStop: () =>
    set((s) => ({
      stopIndex: wrapStopIndex(s.stopIndex - 1, CINEMATIC_STOPS.length),
      paused: false,
    })),

  goToStop: (index) =>
    set({
      stopIndex: wrapStopIndex(index, CINEMATIC_STOPS.length),
      paused: false,
    }),
}))
