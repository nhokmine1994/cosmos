import { focusAny } from '@/app/navigation'
import { useEffect } from 'react'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
}

/** Phím tắt: F bay tới đối tượng đang chọn; / hoặc Ctrl+K mở tìm kiếm; B mở bảng Đã lưu. */
export function useObjectShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isTyping(e)) return
      const ui = useUiStore.getState()
      if (ui.phase !== 'explore' || ui.uiHidden) return
      const openSearch =
        (e.code === 'KeyK' && (e.ctrlKey || e.metaKey) && !e.altKey) ||
        (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey)
      if (openSearch) {
        e.preventDefault()
        if (ui.openPanel !== 'search') ui.togglePanel('search')
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const selected = useSelectionStore.getState().selectedId
      if (e.code === 'KeyF' && selected) focusAny(selected)
      if (e.code === 'KeyB') ui.togglePanel('library')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
