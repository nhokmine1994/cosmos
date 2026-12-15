import { useEffect } from 'react'
import { focusObject } from '@/features/objects'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
}

/** Phím tắt thiên thể: F bay tới đối tượng đang chọn; / hoặc Ctrl+K mở tìm kiếm. */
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
      if (e.code === 'KeyF' && selected) focusObject(selected)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
