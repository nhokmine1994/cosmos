import { useEffect } from 'react'
import { isAction } from '@/features/keybindings'
import {
  cancelDraft,
  createdById,
  redoCreation,
  requestDelete,
  undoCreation,
} from '@/features/creation/actions'
import { useCreationStore } from '@/stores/useCreationStore'
import { useOnboardingStore } from '@/stores/useOnboardingStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { isSkyActive } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
}

/**
 * Phím tắt Creation Studio: N mở/đóng Studio; Ctrl+Z hoàn tác, Ctrl+Shift+Z / Ctrl+Y làm lại;
 * Delete xoá đối tượng tự tạo đang chọn (có hỏi). Đóng Studio (bằng bất kỳ cách nào) bỏ nháp.
 */
export function useCreationShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e)) return
      const ui = useUiStore.getState()
      if (ui.phase !== 'explore' || ui.uiHidden || ui.confirm) return
      if (useOnboardingStore.getState().active || isSkyActive()) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && !e.altKey && (e.code === 'KeyZ' || e.code === 'KeyY')) {
        e.preventDefault()
        if (e.repeat) return
        if (e.code === 'KeyY' || e.shiftKey) redoCreation()
        else undoCreation()
        return
      }
      if (e.repeat || mod || e.altKey) return
      if (isAction(e, 'create')) ui.togglePanel('create')
      if (isAction(e, 'delete')) {
        const id = useSelectionStore.getState().selectedId
        if (id && createdById(id) && !useCreationStore.getState().draft) requestDelete(id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    // Rời bảng Studio (đóng, mở bảng khác) thì bỏ bản nháp đang soạn.
    const unsubscribe = useUiStore.subscribe((s, prev) => {
      if (prev.openPanel === 'create' && s.openPanel !== 'create') cancelDraft()
    })
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      unsubscribe()
    }
  }, [])
}
