import { focusAny } from '@/app/navigation'
import { useCallback } from 'react'
import { ContextMenu } from '@/components/overlays/ContextMenu'
import { getCatalogObject, toggleBookmark } from '@/features/objects'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useSelectionStore } from '@/stores/useSelectionStore'

/** Menu chuột phải trên một thiên thể: Focus, Xem chi tiết, Đánh dấu. */
export function AppContextMenu() {
  const menu = useSelectionStore((s) => s.contextMenu)
  const close = useSelectionStore((s) => s.closeContextMenu)
  const bookmarks = useLibraryStore((s) => s.bookmarks)
  const onClose = useCallback(() => close(), [close])
  const object = menu ? getCatalogObject(menu.objectId) : undefined
  if (!menu || !object) return null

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
          label: bookmarks.includes(object.id) ? 'Bỏ đánh dấu' : 'Đánh dấu',
          onSelect: () => toggleBookmark(object.id),
        },
      ]}
    />
  )
}
