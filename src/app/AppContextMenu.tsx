import { focusAny, followAny } from '@/app/navigation'
import { useCallback } from 'react'
import { ContextMenu } from '@/components/overlays/ContextMenu'
import { createdEntity } from '@/features/creation'
import {
  duplicateCreated,
  enterCreatedSystem,
  insideSystemOf,
  openEdit,
  requestDelete,
} from '@/features/creation/actions'
import { enterExoSystem, getExoSystem, insideExoSystem } from '@/features/exoplanets'
import { toggleBookmark } from '@/features/objects'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { objectName } from './objectInfo'
import { t } from '@/i18n'
import { useKeyLabel } from '@/hooks/useKeyLabel'

/**
 * Menu chuột phải trên một thiên thể: Focus, Xem chi tiết, Yêu thích; đối tượng tự tạo thêm
 * Vào hệ (sao), Sửa, Nhân bản, Xoá.
 */
export function AppContextMenu() {
  const menu = useSelectionStore((s) => s.contextMenu)
  const close = useSelectionStore((s) => s.closeContextMenu)
  const bookmarks = useLibraryStore((s) => s.bookmarks)
  const k = useKeyLabel()
  const onClose = useCallback(() => close(), [close])
  const name = menu ? objectName(menu.objectId) : undefined
  if (!menu || !name) return null
  const object = { id: menu.objectId, name }
  const created = createdEntity(object.id)
  const ownerId = created?.object.id
  const run = (fn: () => void) => () => {
    close()
    fn()
  }
  const createdItems = !created
    ? []
    : [
        ...(created.kind === 'star' && !insideSystemOf(created.object.id)
          ? [
              {
                id: 'enter',
                label: t('Vào hệ', 'Enter system'),
                onSelect: run(() => enterCreatedSystem(object.id)),
              },
            ]
          : []),
        {
          id: 'edit',
          label:
            created.kind === 'moon'
              ? `${t('Sửa', 'Edit')} ${created.object.name}`
              : t('Sửa', 'Edit'),
          onSelect: run(() => openEdit(ownerId!)),
        },
        ...(created.kind === 'moon'
          ? []
          : [
              {
                id: 'duplicate',
                label: t('Nhân bản', 'Duplicate'),
                onSelect: run(() => duplicateCreated(object.id)),
              },
              {
                id: 'delete',
                label: t('Xoá…', 'Delete…'),
                shortcut: k('delete'),
                onSelect: run(() => requestDelete(object.id)),
              },
            ]),
      ]
  const exoItems =
    getExoSystem(object.id) && !insideExoSystem(object.id)
      ? [
          {
            id: 'enter',
            label: t('Vào hệ', 'Enter system'),
            onSelect: run(() => enterExoSystem(object.id)),
          },
        ]
      : []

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
          shortcut: k('focus'),
          onSelect: () => {
            close()
            focusAny(object.id)
          },
        },
        {
          id: 'follow',
          label: t('Theo dõi (Follow)', 'Follow'),
          onSelect: () => {
            close()
            followAny(object.id)
          },
        },
        {
          id: 'details',
          label: t('Xem chi tiết', 'View details'),
          onSelect: () => {
            const sel = useSelectionStore.getState()
            sel.select(object.id)
            sel.setInspectorCollapsed(false)
            close()
          },
        },
        {
          id: 'bookmark',
          label: bookmarks.includes(object.id)
            ? t('Bỏ yêu thích', 'Remove favorite')
            : t('Yêu thích', 'Favorite'),
          onSelect: () => toggleBookmark(object.id, object.name),
        },
        ...createdItems,
        ...exoItems,
      ]}
    />
  )
}
