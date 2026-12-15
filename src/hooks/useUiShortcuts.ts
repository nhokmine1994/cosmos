import { useEffect } from 'react'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
}

/** ESC đóng lớp trên cùng: menu chuột phải → bảng đang mở → bỏ chọn đối tượng. */
function closeTopmost() {
  const sel = useSelectionStore.getState()
  const ui = useUiStore.getState()
  if (sel.contextMenu) sel.closeContextMenu()
  else if (ui.openPanel) ui.closePanel()
  else if (sel.selectedId) sel.select(null)
}

/** Phím tắt giao diện (không phải camera): H ẩn/hiện toàn bộ UI, ESC đóng lớp trên cùng. */
export function useUiShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return
      const ui = useUiStore.getState()
      if (ui.phase === 'splash') return
      if (e.code === 'KeyH') ui.toggleUiHidden()
      else if (e.code === 'Escape') closeTopmost()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
