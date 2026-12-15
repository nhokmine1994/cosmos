import { RATE_PRESETS } from '@/engine/time'

/** Mô tả tốc độ dễ đọc: "Thời gian thực", "1 ngày / giây", "×3.600"… */
export function rateLabel(rate: number): string {
  const named: [number, string][] = [
    [1, 'Thời gian thực'],
    [60, '1 phút / giây'],
    [3_600, '1 giờ / giây'],
    [RATE_PRESETS.dayPerSecond, '1 ngày / giây'],
    [7 * RATE_PRESETS.dayPerSecond, '1 tuần / giây'],
    [RATE_PRESETS.monthPerSecond, '1 tháng / giây'],
    [RATE_PRESETS.yearPerSecond, '1 năm / giây'],
  ]
  const hit = named.find(([r]) => Math.abs(r - rate) < r * 1e-6)
  return hit ? hit[1] : `×${Math.round(rate).toLocaleString('vi-VN')}`
}
