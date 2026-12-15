/** Mốc J2000.0 = 2000-01-01 12:00 (bỏ qua chênh lệch TT − UTC ≈ 1 phút: không đáng kể ở đây). */
export const J2000_MS = Date.UTC(2000, 0, 1, 12)
export const MS_PER_DAY = 86_400_000
export const DAYS_PER_CENTURY = 36_525

/** Số ngày kể từ J2000.0. */
export function daysSinceJ2000(ms: number): number {
  return (ms - J2000_MS) / MS_PER_DAY
}

/** Số thế kỷ Julius kể từ J2000.0 (T trong các công thức JPL). */
export function centuriesSinceJ2000(ms: number): number {
  return daysSinceJ2000(ms) / DAYS_PER_CENTURY
}
