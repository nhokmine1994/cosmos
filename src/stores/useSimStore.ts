import { create } from 'zustand'
import { clampSimTime, simClock } from '@/engine/time/simClock'

interface SimState {
  playing: boolean
  /** Tăng mỗi lần nhảy thời gian (để giao diện cập nhật ngay, không đợi lượt đọc định kỳ). */
  jumpVersion: number

  setPlaying: (playing: boolean) => void
  togglePlaying: () => void
  /** Nhảy tới thời điểm (epoch ms), kẹp trong khoảng dữ liệu hợp lệ. */
  jumpTo: (ms: number) => void
}

/** Điều khiển thời gian mô phỏng (thời điểm hiện tại nằm ở `simClock`, tốc độ ở settings). */
export const useSimStore = create<SimState>()((set) => ({
  playing: true,
  jumpVersion: 0,

  setPlaying: (playing) => set({ playing }),
  togglePlaying: () => set((s) => ({ playing: !s.playing })),
  jumpTo: (ms) => {
    simClock.ms = clampSimTime(ms)
    set((s) => ({ jumpVersion: s.jumpVersion + 1 }))
  },
}))
