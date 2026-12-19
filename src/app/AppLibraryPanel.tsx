import { storableView } from '@/features/my-location/privacyView'
import { focusAny } from '@/app/navigation'
import { LibraryPanel, type LibraryItem } from '@/components/panels/LibraryPanel'
import { getCameraRig } from '@/engine/camera'
import { simClock } from '@/engine/time'
import {
  applyImport,
  buildExport,
  downloadExport,
  goToView,
  readImportFile,
} from '@/features/persistence'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useUiStore } from '@/stores/useUiStore'
import { objectName, objectSubtitle } from './objectInfo'
import { describeView, suggestViewName } from './viewDescription'
import { t } from '@/i18n'

/** Ghép bảng "Đã lưu" với thư viện, camera và xuất/nhập. */
export function AppLibraryPanel() {
  const views = useLibraryStore((s) => s.views)
  const bookmarks = useLibraryStore((s) => s.bookmarks)
  const close = useUiStore((s) => s.closePanel)
  const notify = useUiStore((s) => s.notify)
  const rig = getCameraRig()

  const viewItems: LibraryItem[] = views.map((v) => ({
    id: v.id,
    name: v.name,
    detail: describeView(v.view, v.simTimeMs),
  }))
  const favoriteItems: LibraryItem[] = bookmarks.flatMap((id) => {
    const name = objectName(id)
    return name ? [{ id, name, detail: objectSubtitle(id) ?? '' }] : []
  })

  return (
    <LibraryPanel
      views={viewItems}
      favorites={favoriteItems}
      suggestedViewName={rig ? suggestViewName(rig.getView()) : t('Góc nhìn', 'View')}
      onSaveView={(name) => {
        const storable = storableView()
        if (!storable) return
        if (storable.masked) {
          notify(
            t(
              'Không lưu góc nhìn này vì nó cho biết vị trí của bạn.',
              'This view was not saved because it reveals your location.',
            ),
            'library',
          )
          return
        }
        const { view } = storable
        const saved = useLibraryStore.getState().addView(name, view, simClock.ms)
        notify(t(`Đã lưu góc nhìn "${saved.name}"`, `Saved view "${saved.name}"`), 'library')
      }}
      onGoToView={(id) => {
        const v = useLibraryStore.getState().views.find((x) => x.id === id)
        if (v) goToView(v.view, v.simTimeMs)
      }}
      onRenameView={(id, name) => useLibraryStore.getState().renameView(id, name)}
      onRemoveView={(id) => useLibraryStore.getState().removeView(id)}
      onGoToFavorite={(id) => {
        close()
        focusAny(id)
      }}
      onRemoveFavorite={(id) => useLibraryStore.getState().toggleBookmark(id)}
      onExport={() => {
        const data = buildExport()
        if (!data) return
        downloadExport(data)
        notify(
          t(
            'Đã xuất file JSON (trong thư mục Tải xuống).',
            'Exported a JSON file (in your Downloads folder).',
          ),
          'library',
        )
      }}
      onImport={async (file) => {
        const result = await readImportFile(file)
        if (!result.ok) {
          notify(`${t('Không nhập được', 'Import failed')}: ${result.error}`, 'library')
          return
        }
        applyImport(result.value)
        close()
        notify(t(`Đã nhập "${file.name}".`, `Imported "${file.name}".`), 'library')
      }}
      onClose={close}
    />
  )
}
