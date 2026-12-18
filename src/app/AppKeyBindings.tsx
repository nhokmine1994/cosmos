import { useEffect, useState } from 'react'
import { KeyBindingsEditor } from '@/components/panels/KeyBindingsEditor'
import { assignKey, codeFor, isAssignable, KEY_ACTIONS, keyLabel } from '@/features/keybindings'
import { t } from '@/i18n'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'

/** Mục phím tắt trong Cài đặt: bắt phím mới, đổi chỗ khi trùng, lưu vào settings.keyBindings. */
export function AppKeyBindings() {
  const bindings = useAppStore((s) => s.settings.keyBindings)
  const update = useAppStore((s) => s.updateSettings)
  const [capturing, setCapturing] = useState<string | null>(null)

  useEffect(() => {
    if (!capturing) return
    const onKey = (e: KeyboardEvent) => {
      // Chặn trước mọi phím tắt khác (kể cả ESC đóng bảng).
      e.preventDefault()
      e.stopImmediatePropagation()
      if (e.code === 'Escape') {
        setCapturing(null)
        return
      }
      if (e.repeat || !isAssignable(e.code)) return
      const current = useAppStore.getState().settings.keyBindings
      const { bindings: next, swapped } = assignKey(current, capturing, e.code)
      update({ keyBindings: next })
      setCapturing(null)
      if (swapped) {
        const other = KEY_ACTIONS.find((a) => a.id === swapped)
        useUiStore
          .getState()
          .notify(
            t(
              `Đã đổi chỗ: "${other?.label()}" giờ dùng phím ${keyLabel(codeFor(next, swapped))}.`,
              `Swapped: "${other?.label()}" now uses ${keyLabel(codeFor(next, swapped))}.`,
            ),
            'keybinding',
          )
      }
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [capturing, update])

  const rows = KEY_ACTIONS.map((a) => ({
    id: a.id,
    label: a.label(),
    group: a.group,
    keyLabel: keyLabel(codeFor(bindings, a.id)),
    isDefault: !(a.id in bindings),
  }))

  return (
    <KeyBindingsEditor
      rows={rows}
      capturingId={capturing}
      onCapture={setCapturing}
      onReset={() => update({ keyBindings: {} })}
    />
  )
}
