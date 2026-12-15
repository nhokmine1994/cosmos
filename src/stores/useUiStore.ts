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
  /** Lựa chọn trên màn hình chào lần trước (lưu). Chỉ dùng để focus sẵn nút, không tự bật Fullscreen. */
  displayPreference: DisplayPreference | null

  setPhase: (phase: ScreenPhase) => void
  setUiHidden: (hidden: boolean) => void
  toggleUiHidden: () => void
  setDisplayPreference: (preference: DisplayPreference) => void
}

/** Trạng thái giao diện (không phải mô phỏng). Chỉ các tuỳ chọn người dùng được lưu. */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      phase: 'splash',
      uiHidden: false,
      displayPreference: null,

      setPhase: (phase) => set({ phase }),
      setUiHidden: (uiHidden) => set({ uiHidden }),
      toggleUiHidden: () => set((s) => ({ uiHidden: !s.uiHidden })),
      setDisplayPreference: (displayPreference) => set({ displayPreference }),
    }),
    {
      name: 'cosmos-ui',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ displayPreference: s.displayPreference }),
    },
  ),
)
