import { locale, t } from '@/i18n'

/** "vừa xong", "5 phút trước", "2 giờ trước", "3 ngày trước", hoặc ngày khi lâu hơn một tuần. */
export function relativeTime(ms: number, now = Date.now()): string {
  const s = Math.max(0, (now - ms) / 1000)
  if (s < 60) return t('vừa xong', 'just now')
  if (s < 3600) return `${Math.floor(s / 60)} ${t('phút trước', 'min ago')}`
  if (s < 86_400) return `${Math.floor(s / 3600)} ${t('giờ trước', 'h ago')}`
  if (s < 7 * 86_400) return `${Math.floor(s / 86_400)} ${t('ngày trước', 'days ago')}`
  return new Date(ms).toLocaleDateString(locale())
}
