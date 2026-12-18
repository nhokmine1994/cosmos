import { t } from '@/i18n'

/** Gợi ý cử chỉ cho tablet (điện thoại: ẩn gợi ý cho gọn, xem thông báo lần đầu). */
export function touchHelp(): string {
  return t(
    '1 ngón: xoay · 2 ngón: zoom & di chuyển · Chạm: chọn · Chạm đúp: Focus · Giữ: menu · 3 ngón: ẩn/hiện giao diện',
    '1 finger: rotate · 2 fingers: zoom & move · Tap: select · Double tap: focus · Hold: menu · 3 fingers: hide/show interface',
  )
}
