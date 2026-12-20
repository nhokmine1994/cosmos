import { t } from '@/i18n'

/** Nhóm hiển thị trong Cài đặt. */
export type ActionGroup = 'camera' | 'ui'

export interface KeyAction {
  id: string
  /** Mã phím mặc định (KeyboardEvent.code) — cũng là mã "chuẩn" mà engine/hook kiểm tra. */
  defaultCode: string
  group: ActionGroup
  label: () => string
}

/**
 * Các hành động gán lại được. ESC (đóng lớp trên cùng), Ctrl+K, Ctrl+Z/Y và phím mũi tên cố định.
 * Thứ tự = thứ tự hiển thị trong bảng Cài đặt.
 */
export const KEY_ACTIONS: readonly KeyAction[] = [
  {
    id: 'forward',
    defaultCode: 'KeyW',
    group: 'camera',
    label: () => t('Tiến / phóng to', 'Forward / zoom in'),
  },
  {
    id: 'back',
    defaultCode: 'KeyS',
    group: 'camera',
    label: () => t('Lùi / thu nhỏ', 'Back / zoom out'),
  },
  {
    id: 'left',
    defaultCode: 'KeyA',
    group: 'camera',
    label: () => t('Sang trái / xoay trái', 'Left / orbit left'),
  },
  {
    id: 'right',
    defaultCode: 'KeyD',
    group: 'camera',
    label: () => t('Sang phải / xoay phải', 'Right / orbit right'),
  },
  { id: 'up', defaultCode: 'KeyE', group: 'camera', label: () => t('Lên', 'Up') },
  { id: 'down', defaultCode: 'KeyQ', group: 'camera', label: () => t('Xuống', 'Down') },
  { id: 'boost', defaultCode: 'ShiftLeft', group: 'camera', label: () => t('Tăng tốc', 'Boost') },
  { id: 'recenter', defaultCode: 'KeyR', group: 'camera', label: () => t('Về tâm', 'Recenter') },
  {
    id: 'cameraMode',
    defaultCode: 'KeyC',
    group: 'camera',
    label: () => t('Đổi chế độ camera', 'Switch camera mode'),
  },
  {
    id: 'focus',
    defaultCode: 'KeyF',
    group: 'ui',
    label: () => t('Bay tới đối tượng chọn', 'Fly to selection'),
  },
  { id: 'search', defaultCode: 'Slash', group: 'ui', label: () => t('Tìm kiếm', 'Search') },
  { id: 'library', defaultCode: 'KeyB', group: 'ui', label: () => t('Đã lưu', 'Saved') },
  {
    id: 'create',
    defaultCode: 'KeyN',
    group: 'ui',
    label: () => t('Creation Studio', 'Creation Studio'),
  },
  { id: 'cinematic', defaultCode: 'KeyV', group: 'ui', label: () => t('Cinematic', 'Cinematic') },
  {
    id: 'hideUi',
    defaultCode: 'KeyH',
    group: 'ui',
    label: () => t('Ẩn / hiện giao diện', 'Hide / show UI'),
  },
  {
    id: 'photo',
    defaultCode: 'KeyP',
    group: 'ui',
    label: () => t('Chụp ảnh', 'Take a photo'),
  },
  {
    id: 'sandbox',
    defaultCode: 'KeyG',
    group: 'ui',
    label: () => t('Hộp cát hấp dẫn', 'Gravity sandbox'),
  },
  {
    id: 'delete',
    defaultCode: 'Delete',
    group: 'ui',
    label: () => t('Xoá đối tượng tự tạo', 'Delete created object'),
  },
]

export type KeyBindings = Readonly<Record<string, string>>

const BY_ID = new Map(KEY_ACTIONS.map((a) => [a.id, a]))
const DEFAULT_CODES = new Set(KEY_ACTIONS.map((a) => a.defaultCode))

/** Phím không cho gán (dành cho hệ thống / đóng lớp / phím bổ trợ). */
const RESERVED = new Set([
  'Escape',
  'Tab',
  'Enter',
  'NumpadEnter',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
  'ContextMenu',
  'CapsLock',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'F5',
  'F11',
  'F12',
])

export function isAssignable(code: string): boolean {
  return /^[A-Za-z0-9]{1,24}$/.test(code) && !RESERVED.has(code)
}

/**
 * Phím đang gán cho hành động (ghi đè của người dùng, hoặc mặc định). '' = chưa có phím: hành động
 * mới thêm mà phím mặc định của nó đã được người dùng gán cho việc khác từ trước.
 */
export function codeFor(bindings: KeyBindings, id: string): string {
  const own = bindings[id]
  if (own) return own
  const code = BY_ID.get(id)?.defaultCode ?? ''
  return Object.values(bindings).includes(code) ? '' : code
}

/**
 * Gán `code` cho `id`. Nếu phím đã thuộc hành động khác thì hai hành động đổi phím cho nhau.
 * Trả về bindings mới (chỉ lưu các mục khác mặc định) và id hành động bị đổi (nếu có).
 */
export function assignKey(
  bindings: KeyBindings,
  id: string,
  code: string,
): { bindings: Record<string, string>; swapped: string | null } {
  if (!BY_ID.has(id) || !isAssignable(code)) return { bindings: { ...bindings }, swapped: null }
  const previous = codeFor(bindings, id)
  const full: Record<string, string> = {}
  for (const a of KEY_ACTIONS) full[a.id] = codeFor(bindings, a.id)
  let swapped: string | null = null
  for (const a of KEY_ACTIONS) {
    if (a.id !== id && full[a.id] === code) {
      full[a.id] = previous
      swapped = a.id
    }
  }
  full[id] = code
  return { bindings: compact(full), swapped }
}

/** Bỏ các mục trùng mặc định và id lạ. */
export function compact(bindings: KeyBindings): Record<string, string> {
  const out: Record<string, string> = {}
  for (const a of KEY_ACTIONS) {
    const code = bindings[a.id]
    if (code && code !== a.defaultCode && isAssignable(code)) out[a.id] = code
  }
  return out
}

/**
 * Bảng phím thật → mã chuẩn của hành động. Phím chuẩn mà không còn hành động nào dùng → null
 * (bỏ qua); phím khác (mũi tên, …) giữ nguyên.
 */
export function buildKeyMap(bindings: KeyBindings): (code: string) => string | null {
  const map = new Map<string, string>()
  for (const a of KEY_ACTIONS) {
    const code = codeFor(bindings, a.id)
    if (code) map.set(code, a.defaultCode)
  }
  return (code) => {
    const mapped = map.get(code)
    if (mapped) return mapped
    // Shift phải đi theo Shift trái (thường là Tăng tốc).
    if (code === 'ShiftRight') return map.get('ShiftLeft') ?? null
    return DEFAULT_CODES.has(code) ? null : code
  }
}

/** Tên phím ngắn để hiển thị: KeyW → W, Slash → /, ShiftLeft → Shift. */
export function keyLabel(code: string): string {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3)
  if (/^Digit\d$/.test(code)) return code.slice(5)
  if (/^Numpad\d$/.test(code)) return 'Num ' + code.slice(6)
  const named: Record<string, string> = {
    '': '—',
    Slash: '/',
    Backslash: '\\',
    Period: '.',
    Comma: ',',
    Semicolon: ';',
    Quote: "'",
    BracketLeft: '[',
    BracketRight: ']',
    Minus: '-',
    Equal: '=',
    Backquote: '`',
    ShiftLeft: 'Shift',
    ShiftRight: 'Shift R',
    Space: t('Cách', 'Space'),
    Delete: 'Del',
    Backspace: '⌫',
    Insert: 'Ins',
    PageUp: 'PgUp',
    PageDown: 'PgDn',
  }
  return named[code] ?? code
}
