import { getCameraRig } from '@/engine/camera'
import { playSelectSound } from '@/features/audio'
import { t } from '@/i18n'
import { useAppStore } from '@/stores/useAppStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'
import { getCatalogObject } from './catalog'
import { focusDistance, focusFlightSeconds, focusPose } from './focus'

/** Chọn đối tượng (null = bỏ chọn). Mở Inspector ở dạng đầy đủ. */
export function selectObject(id: string | null) {
  const sel = useSelectionStore.getState()
  if (id && id !== sel.selectedId) playSelectSound()
  sel.select(id)
  sel.closeContextMenu()
  if (id) sel.setInspectorCollapsed(false)
}

/**
 * Focus: chọn rồi bay tới đối tượng, kết thúc ở chế độ Orbit quay quanh nó.
 * Giảm chuyển động → tới ngay.
 */
export function focusObject(id: string) {
  const o = getCatalogObject(id)
  const rig = getCameraRig()
  if (!o || !rig) return
  selectObject(id)
  const from = rig.getPose().position
  const pose = focusPose(o, from)
  const startDistance = Math.hypot(
    from[0] - o.position[0],
    from[1] - o.position[1],
    from[2] - o.position[2],
  )
  const app = useAppStore.getState()
  const seconds = app.settings.reducedMotion
    ? 0
    : focusFlightSeconds(startDistance, focusDistance(o))
  app.setCameraMode('orbit')
  rig.flyTo(pose, seconds)
}

/** Thêm / bỏ yêu thích, có thông báo nhẹ. */
export function toggleBookmark(id: string, name = getCatalogObject(id)?.name) {
  if (!name) return
  const lib = useLibraryStore.getState()
  const wasBookmarked = lib.bookmarks.includes(id)
  lib.toggleBookmark(id)
  useUiStore
    .getState()
    .notify(
      wasBookmarked
        ? t(`Đã bỏ ${name} khỏi Yêu thích`, `Removed ${name} from Favorites`)
        : t(`Đã thêm ${name} vào Yêu thích`, `Added ${name} to Favorites`),
      'bookmark',
    )
  useSelectionStore.getState().closeContextMenu()
}
