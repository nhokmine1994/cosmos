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
      suggestedViewName={rig ? suggestViewName(rig.getView()) : 'Góc nhìn'}
      onSaveView={(name) => {
        const view = getCameraRig()?.getView()
        if (!view) return
        const saved = useLibraryStore.getState().addView(name, view, simClock.ms)
        notify(`Đã lưu góc nhìn "${saved.name}"`, 'library')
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
        notify('Đã xuất file JSON (trong thư mục Tải xuống).', 'library')
      }}
      onImport={async (file) => {
        const result = await readImportFile(file)
        if (!result.ok) {
          notify(`Không nhập được: ${result.error}`, 'library')
          return
        }
        applyImport(result.value)
        close()
        notify(`Đã nhập "${file.name}".`, 'library')
      }}
      onClose={close}
    />
  )
}
