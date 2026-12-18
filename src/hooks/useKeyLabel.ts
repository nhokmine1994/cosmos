import { useCallback } from 'react'
import { codeFor, keyLabel } from '@/features/keybindings'
import { useAppStore } from '@/stores/useAppStore'

/** Hàm id hành động → tên phím đang gán (cập nhật khi người dùng đổi phím tắt). */
export function useKeyLabel(): (id: string) => string {
  const bindings = useAppStore((s) => s.settings.keyBindings)
  return useCallback((id: string) => keyLabel(codeFor(bindings, id)), [bindings])
}
