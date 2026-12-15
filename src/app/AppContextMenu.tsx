import { focusAny } from '@/app/navigation'
import { useCallback } from 'react'
import { ContextMenu } from '@/components/overlays/ContextMenu'
import { toggleBookmark } from '@/features/objects'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { objectName } from './objectInfo'

/** Menu chuột phải trên một thiên thể: Focus, Xem chi tiết, Yêu thích. */
export function AppContextMenu() {
  const menu = useSelectionStore((s) => s.contextMenu)
  const close = useSelectionStore((s) => s.closeContextMenu)
  const bookmarks = useLibraryStore((s) => s.bookmarks)
  const onClose = useCallback(() => close(), [close])
  const name = menu ? objectName(menu.objectId) : undefined
  if (!menu || !name) return null
  const object = { id: menu.objectId, name }

  return (
    <ContextMenu
      x={menu.x}
      y={menu.y}
      title={object.name}
      onClose={onClose}
      items={[
        {
          id: 'focus',
          label: 'Focus',
          shortcut: 'F',
          onSelect: () => {
            close()
            focusAny(object.id)
          },
        },
        {
          id: 'details',
          label: 'Xem chi tiết',
          onSelect: () => {
            const sel = useSelectionStore.getState()
            sel.select(object.id)
            sel.setInspectorCollapsed(false)
            close()
          },
        },
        {
          id: 'bookmark',
          label: bookmarks.includes(object.id) ? 'Bỏ yêu thích' : 'Yêu thích',
          onSelect: () => toggleBookmark(object.id, object.name),
        },
      ]}
    />
  )
}
