import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { AppSettings, CameraMode, SelectedObject, ViewMode } from '@/types/app'

export const DEFAULT_SETTINGS: AppSettings = {
  quality: 'high',
  showLabels: true,
  showOrbits: true,
  showGrid: false,
  timeScale: 1,
  reducedMotion: false,
  adaptiveQuality: true,
}

interface AppState {
  viewMode: ViewMode
  cameraMode: CameraMode
  selected: SelectedObject | null
  hovered: SelectedObject | null
  settings: AppSettings

  setViewMode: (mode: ViewMode) => void
  setCameraMode: (mode: CameraMode) => void
  toggleCameraMode: () => void
  select: (object: SelectedObject | null) => void
  setHovered: (object: SelectedObject | null) => void
  updateSettings: (patch: Partial<AppSettings>) => void
  resetSettings: () => void
}

/** Store toàn cục. Chỉ `settings` được lưu vào localStorage. */
export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      viewMode: 'galaxy',
      cameraMode: 'orbit',
      selected: null,
      hovered: null,
      settings: DEFAULT_SETTINGS,

      setViewMode: (viewMode) => set({ viewMode, selected: null, hovered: null }),
      setCameraMode: (cameraMode) => set({ cameraMode }),
      toggleCameraMode: () =>
        set((s) => ({ cameraMode: s.cameraMode === 'orbit' ? 'free' : 'orbit' })),
      select: (selected) => set({ selected }),
      setHovered: (hovered) => set({ hovered }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
    }),
    {
      name: 'cosmos-app',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ settings: s.settings }),
      // Gộp với mặc định để cài đặt mới thêm sau này luôn có giá trị.
      merge: (persisted, current) => ({
        ...current,
        settings: {
          ...DEFAULT_SETTINGS,
          ...(persisted as Partial<Pick<AppState, 'settings'>> | undefined)?.settings,
        },
      }),
    },
  ),
)
