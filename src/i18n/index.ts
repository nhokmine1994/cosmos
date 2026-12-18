/**
 * Song ngữ Tiếng Việt / English (spec: "Ngôn ngữ: Tiếng Việt / English").
 * Cách dùng: `t('Tìm kiếm', 'Search')` — chuỗi hai thứ tiếng đặt cạnh nhau ngay tại chỗ dùng
 * (không cần quản lý khoá). Ngôn ngữ hiện tại nằm ở `settings.language` (useAppStore), được
 * đồng bộ vào đây bởi `startLanguageSync` trước khi React vẽ lại; UiLayer gắn `key` theo ngôn
 * ngữ nên mọi chuỗi đổi ngay.
 */
export type Lang = 'vi' | 'en'

export const LANGS: readonly Lang[] = ['vi', 'en']

let current: Lang = 'vi'
const listeners = new Set<(lang: Lang) => void>()

export function getLang(): Lang {
  return current
}

export function setLang(lang: Lang) {
  if (lang !== 'vi' && lang !== 'en') return
  if (typeof document !== 'undefined') document.documentElement.lang = lang
  if (lang === current) return
  current = lang
  for (const l of listeners) l(lang)
}

export function onLangChange(listener: (lang: Lang) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Chuỗi theo ngôn ngữ hiện tại. */
export function t(vi: string, en: string): string {
  return current === 'en' ? en : vi
}

/** Bản dịch có sẵn trong dữ liệu (khối `en`): thiếu thì dùng tiếng Việt. */
export function pick<T>(vi: T, en: T | undefined | null): T {
  return current === 'en' && en !== undefined && en !== null ? en : vi
}

/** Locale cho Intl (số, ngày giờ). */
export function locale(): string {
  return current === 'en' ? 'en-US' : 'vi-VN'
}

/** Số theo locale hiện tại. */
export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return value.toLocaleString(locale(), options)
}

export function isLang(value: unknown): value is Lang {
  return value === 'vi' || value === 'en'
}
