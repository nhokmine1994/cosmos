import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { idbStorage } from '@/services/idbStorage'
import type {
  AppSettings,
  CameraMode,
  EffectSettings,
  LayerId,
  LayerVisibility,
  SelectedObject,
  ViewMode,
} from '@/types/app'

export const DEFAULT_LAYERS: LayerVisibility = {
  stars: true,
  nebulae: true,
  blackHoles: true,
  labels: true,
  grid: false,
  orbits: true,
  nearbyStars: true,
  exoplanets: true,
}

export const DEFAULT_EFFECTS: EffectSettings = {
  bloom: true,
  bloomIntensity: 1,
  starGlow: true,
  cosmicDust: true,
  atmosphereGlow: true,
}

export const DEFAULT_SETTINGS: AppSettings = {
  quality: 'high',
  layers: DEFAULT_LAYERS,
  effects: DEFAULT_EFFECTS,
  timeScale: 1,
  sizeScale: 'exaggerated',
  reducedMotion: false,
  adaptiveQuality: true,
  earthDetail: true,
  language: 'vi',
  keyBindings: {},
}

interface AppState {
  viewMode: ViewMode
  /** Sao chủ của hệ đang vào / vào gần nhất ('sun', id sao tự tạo hoặc id sao có hành tinh thật). */
  systemHost: string
  cameraMode: CameraMode
  selected: SelectedObject | null
  hovered: SelectedObject | null
  settings: AppSettings

  setViewMode: (mode: ViewMode) => void
  setSystemHost: (host: string) => void
  setCameraMode: (mode: CameraMode) => void
  toggleCameraMode: () => void
  select: (object: SelectedObject | null) => void
  setHovered: (object: SelectedObject | null) => void
  updateSettings: (patch: Partial<AppSettings>) => void
  resetSettings: () => void
  setLayer: (layer: LayerId, visible: boolean) => void
  resetLayers: () => void
  setEffect: <K extends keyof EffectSettings>(effect: K, value: EffectSettings[K]) => void
  resetEffects: () => void
}

/** Store toàn cục. Chỉ `settings` được lưu (IndexedDB). */
export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      viewMode: 'galaxy',
      systemHost: 'sun',
      cameraMode: 'orbit',
      selected: null,
      hovered: null,
      settings: DEFAULT_SETTINGS,

      setViewMode: (viewMode) => set({ viewMode, selected: null, hovered: null }),
      setSystemHost: (systemHost) => set({ systemHost }),
      setCameraMode: (cameraMode) => set({ cameraMode }),
      toggleCameraMode: () =>
        set((s) => ({ cameraMode: s.cameraMode === 'orbit' ? 'free' : 'orbit' })),
      select: (selected) => set({ selected }),
      setHovered: (hovered) => set({ hovered }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
      setLayer: (layer, visible) =>
        set((s) => ({
          settings: { ...s.settings, layers: { ...s.settings.layers, [layer]: visible } },
        })),
      resetLayers: () => set((s) => ({ settings: { ...s.settings, layers: DEFAULT_LAYERS } })),
      setEffect: (effect, value) =>
        set((s) => ({
          settings: { ...s.settings, effects: { ...s.settings.effects, [effect]: value } },
        })),
      resetEffects: () => set((s) => ({ settings: { ...s.settings, effects: DEFAULT_EFFECTS } })),
    }),
    {
      name: 'cosmos-app',
      version: 2,
      storage: createJSONStorage(() => idbStorage),
      // Tốc độ thời gian thuộc về phiên (lưu cùng thời điểm mô phỏng, hỏi trước khi khôi phục),
      // không tự áp dụng khi mở lại.
      partialize: (s) => ({ settings: { ...s.settings, timeScale: DEFAULT_SETTINGS.timeScale } }),
      migrate: migrateSettings,
      // Gộp với mặc định để cài đặt mới thêm sau này luôn có giá trị.
      merge: (persisted, current) => {
        const saved = (persisted as Partial<Pick<AppState, 'settings'>> | undefined)?.settings
        return {
          ...current,
          settings: {
            ...DEFAULT_SETTINGS,
            ...saved,
            timeScale: DEFAULT_SETTINGS.timeScale,
            layers: { ...DEFAULT_LAYERS, ...saved?.layers },
            effects: { ...DEFAULT_EFFECTS, ...saved?.effects },
            keyBindings: { ...saved?.keyBindings },
          },
        }
      },
    },
  ),
)

/** v1 → v2: showLabels/showOrbits/showGrid → layers. */
export function migrateSettings(persisted: unknown, version: number) {
  const state = (persisted ?? {}) as { settings?: Record<string, unknown> }
  if (version < 2 && state.settings) {
    const { showLabels, showOrbits, showGrid, ...rest } = state.settings
    state.settings = {
      ...rest,
      layers: {
        ...DEFAULT_LAYERS,
        labels: showLabels ?? DEFAULT_LAYERS.labels,
        orbits: showOrbits ?? DEFAULT_LAYERS.orbits,
        grid: showGrid ?? DEFAULT_LAYERS.grid,
      },
    }
  }
  // merge() bên dưới điền nốt giá trị thiếu từ DEFAULT_SETTINGS.
  return state as unknown as Pick<AppState, 'settings'>
}
