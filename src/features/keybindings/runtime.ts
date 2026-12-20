import { useAppStore } from '@/stores/useAppStore'
import { buildKeyMap, codeFor, type KeyBindings } from './bindings'

let cachedFor: KeyBindings | null = null
let cachedMap: (code: string) => string | null = (c) => c

function bindings(): KeyBindings {
  return useAppStore.getState().settings.keyBindings
}

/** Phím thật → mã chuẩn (cho InputController của camera). */
export function mapCameraKey(code: string): string | null {
  const b = bindings()
  if (b !== cachedFor) {
    cachedFor = b
    cachedMap = buildKeyMap(b)
  }
  return cachedMap(code)
}

/** Sự kiện phím có ứng với hành động `id` (theo phím người dùng đã gán)? */
export function isAction(e: KeyboardEvent, id: string): boolean {
  return e.code !== '' && e.code === codeFor(bindings(), id)
}
