import { useEffect } from 'react'
import { isAction } from '@/features/keybindings'
import { endOnboarding } from '@/app/onboarding'
import { takePhoto } from '@/app/photo'
import { closeSky } from '@/app/sky'
import { useCinematicStore } from '@/stores/useCinematicStore'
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
 * ESC đóng lớp trên cùng: hộp xác nhận → đang nhìn trời (cúi về mặt đất) → menu chuột phải → kiến thức nhanh → form Creation Studio (về danh sách)
 * → bảng đang mở → phần giới thiệu → bỏ chọn đối tượng.
 */
function closeTopmost() {
  const cin = useCinematicStore.getState()
  const sel = useSelectionStore.getState()
  const ui = useUiStore.getState()
  const creation = useCreationStore.getState()
  if (cin.active) cin.stop()
  else if (ui.confirm) ui.closeConfirm()
  else if (isSkyActive()) closeSky()
  else if (sel.contextMenu) sel.closeContextMenu()
  else if (ui.factsOpen) ui.setFactsOpen(false)
  else if (ui.openPanel === 'create' && creation.draft) creation.setDraft(null)
  else if (ui.openPanel) ui.closePanel()
  else if (useOnboardingStore.getState().active) endOnboarding()
  else if (sel.selectedId) sel.select(null)
}

/** Phím tắt giao diện (không phải camera): P chụp ảnh, H ẩn/hiện UI, V bật/tắt Cinematic, ESC đóng lớp trên cùng. */
export function useUiShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return
      if (isAction(e, 'photo')) {
        void takePhoto()
        return
      }
      const ui = useUiStore.getState()
      if (ui.phase === 'splash') return
      if (isAction(e, 'hideUi')) ui.toggleUiHidden()
      else if (
        isAction(e, 'cinematic') &&
        ui.phase === 'explore' &&
        !useOnboardingStore.getState().active &&
        !isSkyActive() &&
        (!ui.uiHidden || useCinematicStore.getState().active)
      ) {
        useCinematicStore.getState().toggle()
      } else if (e.code === 'Escape') closeTopmost()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
