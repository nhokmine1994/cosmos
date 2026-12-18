import { RATE_PRESETS } from '@/engine/time'
import { locale, t } from '@/i18n'

/** Mô tả tốc độ dễ đọc: "Thời gian thực", "1 ngày / giây", "×3.600"… */
export function rateLabel(rate: number): string {
  const named: [number, string][] = [
    [1, t('Thời gian thực', 'Real time')],
    [60, t('1 phút / giây', '1 minute / second')],
    [3_600, t('1 giờ / giây', '1 hour / second')],
    [RATE_PRESETS.dayPerSecond, t('1 ngày / giây', '1 day / second')],
    [7 * RATE_PRESETS.dayPerSecond, t('1 tuần / giây', '1 week / second')],
    [RATE_PRESETS.monthPerSecond, t('1 tháng / giây', '1 month / second')],
    [RATE_PRESETS.yearPerSecond, t('1 năm / giây', '1 year / second')],
  ]
  const hit = named.find(([r]) => Math.abs(r - rate) < r * 1e-6)
  return hit ? hit[1] : `×${Math.round(rate).toLocaleString(locale())}`
}
