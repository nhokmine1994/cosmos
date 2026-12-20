/**
 * Đồng hồ mô phỏng: thời điểm hiện tại (epoch ms, UTC) — biến thay đổi mỗi frame nên để ngoài
 * React/Zustand (giao diện đọc định kỳ). Trạng thái chạy/dừng và tốc độ ở store.
 */
export const simClock = { ms: Date.now() }

/** Khoảng thời gian bảng phần tử quỹ đạo JPL còn chính xác (bảng 1: 1800–2050). */
export const SIM_RANGE = {
  min: Date.UTC(1800, 0, 1),
  max: Date.UTC(2050, 11, 31, 23, 59, 59),
}

export function clampSimTime(ms: number): number {
  return Math.min(SIM_RANGE.max, Math.max(SIM_RANGE.min, ms))
}

const DAY = 86_400
/** Bậc tốc độ (giây mô phỏng / giây thực) cho nút nhanh hơn / chậm hơn. */
export const RATE_STEPS = [1, 60, 3_600, DAY, 7 * DAY, 30.436875 * DAY, 365.25 * DAY] as const
export const RATE_PRESETS = {
  realtime: 1,
  minutePerSecond: 60,
  hourPerSecond: 3_600,
  dayPerSecond: DAY,
  monthPerSecond: 30.436875 * DAY,
  yearPerSecond: 365.25 * DAY,
} as const

/** Bậc kế tiếp nhanh hơn (+1) / chậm hơn (−1) so với tốc độ hiện tại; null = đã ở đầu/cuối. */
export function stepRate(rate: number, direction: 1 | -1): number | null {
  if (direction > 0) return RATE_STEPS.find((r) => r > rate * 1.0001) ?? null
  return [...RATE_STEPS].reverse().find((r) => r < rate * 0.9999) ?? null
}
