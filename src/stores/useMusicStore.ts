import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

interface MusicState {
  /** Nhạc nền đang được bật (mặc định bật; phát sau thao tác đầu tiên của người dùng). */
  enabled: boolean
  setEnabled: (enabled: boolean) => void
}

/** Lựa chọn nhạc nền của thiết bị này (localStorage): không nằm trong cài đặt hay file xuất. */
export const useMusicStore = create<MusicState>()(
  persist(
    (set) => ({
      enabled: true,
      setEnabled: (enabled) => set({ enabled }),
    }),
    {
      name: 'cosmos-music',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ enabled: s.enabled }),
    },
  ),
)
