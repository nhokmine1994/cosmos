import { useEffect } from 'react'
import { useUiStore } from '@/stores/useUiStore'

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
}

/** Phím tắt giao diện (không phải camera): H ẩn/hiện toàn bộ UI, ESC đóng bảng đang mở. */
export function useUiShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return
      const ui = useUiStore.getState()
      if (ui.phase === 'splash') return
      if (e.code === 'KeyH') ui.toggleUiHidden()
      else if (e.code === 'Escape' && ui.openPanel) ui.closePanel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
