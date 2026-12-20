import { focusAny } from '@/app/navigation'
import { useEffect } from 'react'
import { isAction } from '@/features/keybindings'
import { useOnboardingStore } from '@/stores/useOnboardingStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { isSkyActive } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
}

/** Phím tắt (gán lại được, xem features/keybindings): F bay tới đối tượng đang chọn; / hoặc Ctrl+K mở tìm kiếm; B mở bảng Đã lưu. */
export function useObjectShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isTyping(e)) return
      const ui = useUiStore.getState()
      if (ui.phase !== 'explore' || ui.uiHidden || isSkyActive()) return
      // Đang giới thiệu: chỉ giữ phím bay tới đối tượng chọn.
      const onboarding = useOnboardingStore.getState().active
      const openSearch =
        (e.code === 'KeyK' && (e.ctrlKey || e.metaKey) && !e.altKey) ||
        (isAction(e, 'search') && !e.ctrlKey && !e.metaKey && !e.altKey)
      if (openSearch) {
        e.preventDefault()
        if (onboarding) return
        if (ui.openPanel !== 'search') ui.togglePanel('search')
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const selected = useSelectionStore.getState().selectedId
      if (isAction(e, 'focus') && selected) focusAny(selected)
      if (onboarding) return
      if (isAction(e, 'library')) ui.togglePanel('library')
      if (isAction(e, 'sandbox')) ui.togglePanel('sandbox')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
