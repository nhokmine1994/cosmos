import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * Giai đoạn màn hình:
 * - splash: màn hình chào, camera tự trôi, người dùng chưa điều khiển;
 * - intro: camera bay vào (có thể bỏ qua);
 * - explore: Galaxy Explorer, người dùng điều khiển.
 */
export type ScreenPhase = 'splash' | 'intro' | 'explore'

/** Lựa chọn hiển thị lần gần nhất trên màn hình chào. */
export type DisplayPreference = 'fullscreen' | 'windowed'

interface UiState {
  phase: ScreenPhase
  /** Ẩn toàn bộ giao diện (phím H): chỉ còn không gian 3D. */
  uiHidden: boolean

  setPhase: (phase: ScreenPhase) => void
  setUiHidden: (hidden: boolean) => void
  toggleUiHidden: () => void
}

/** Trạng thái giao diện (không phải mô phỏng). Chỉ các tuỳ chọn người dùng được lưu. */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      phase: 'splash',
      uiHidden: false,

      setPhase: (phase) => set({ phase }),
      setUiHidden: (uiHidden) => set({ uiHidden }),
      toggleUiHidden: () => set((s) => ({ uiHidden: !s.uiHidden })),
    }),
    {
      name: 'cosmos-ui',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: () => ({}),
    },
  ),
)
