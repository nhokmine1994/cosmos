import { useRef, useState, type KeyboardEvent } from 'react'
import { Panel } from './Panel'
import { t } from '@/i18n'

export interface LibraryItem {
  id: string
  name: string
  detail: string
}

interface LibraryPanelProps {
  views: readonly LibraryItem[]
  favorites: readonly LibraryItem[]
  /** Gợi ý tên cho góc nhìn mới (vd. "Quanh Sao Mộc"). */
  suggestedViewName: string
  onSaveView: (name: string) => void
  onGoToView: (id: string) => void
  onRenameView: (id: string, name: string) => void
  onRemoveView: (id: string) => void
  onGoToFavorite: (id: string) => void
  onRemoveFavorite: (id: string) => void
  onExport: () => void
  onImport: (file: File) => void
  onClose: () => void
}

const BUTTON =
  'rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-white/80 transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none'
const ICON_BUTTON =
  'rounded px-1.5 py-0.5 text-white/45 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none'
const INPUT =
  'min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder:text-white/35 focus:border-sky-300/60 focus:outline-none'
const SECTION = 'mb-1.5 text-[11px] font-semibold tracking-[0.15em] text-white/45 uppercase'

/** Bảng "Đã lưu": góc nhìn có tên, thiên thể yêu thích, sao lưu JSON. Chỉ hiển thị. */
export function LibraryPanel(p: LibraryPanelProps) {
  const [newName, setNewName] = useState('')
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const save = () => {
    p.onSaveView(newName.trim() || p.suggestedViewName)
    setNewName('')
  }
  const commitRename = () => {
    if (editing) p.onRenameView(editing.id, editing.name)
    setEditing(null)
  }
  // ESC trong ô nhập chỉ huỷ việc đang gõ, không đóng bảng.
  const stopEscape = (e: KeyboardEvent, cancel: () => void) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      cancel()
    }
  }

  return (
    <Panel title={t('Đã lưu', 'Saved')} onClose={p.onClose}>
      <h3 className={SECTION}>{t('Góc nhìn', 'Views')}</h3>
      <form
        className="mb-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => stopEscape(e, () => setNewName(''))}
          placeholder={p.suggestedViewName}
          maxLength={60}
          aria-label={t('Tên góc nhìn', 'View name')}
          className={INPUT}
        />
        <button type="submit" className={BUTTON}>
          {t('Lưu góc nhìn', 'Save view')}
        </button>
      </form>
      <ul className="mb-4 max-h-44 overflow-y-auto">
        {p.views.length === 0 && (
          <li className="py-1 text-xs text-white/40">
            {t(
              'Chưa có. Lưu góc nhìn hiện tại để quay lại sau.',
              'Nothing yet. Save the current view to come back to it later.',
            )}
          </li>
        )}
        {p.views.map((v) =>
          editing?.id === v.id ? (
            <li key={v.id} className="flex gap-2 py-1">
              <input
                autoFocus
                value={editing.name}
                onChange={(e) => setEditing({ id: v.id, name: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename()
                  stopEscape(e, () => setEditing(null))
                }}
                onBlur={commitRename}
                maxLength={60}
                aria-label={`${t('Tên mới cho', 'New name for')} ${v.name}`}
                className={INPUT}
              />
            </li>
          ) : (
            <li key={v.id} className="group flex items-center gap-1 rounded-lg hover:bg-white/5">
              <button
                type="button"
                onClick={() => p.onGoToView(v.id)}
                className="min-w-0 flex-1 rounded-lg px-2 py-1 text-left focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
              >
                <span className="block truncate text-white/85">{v.name}</span>
                <span className="block truncate text-[11px] text-white/45">{v.detail}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditing({ id: v.id, name: v.name })}
                aria-label={`${t('Đổi tên', 'Rename')} ${v.name}`}
                className={ICON_BUTTON}
              >
                ✎
              </button>
              <button
                type="button"
                onClick={() => p.onRemoveView(v.id)}
                aria-label={`${t('Xoá', 'Delete')} ${v.name}`}
                className={ICON_BUTTON}
              >
                ×
              </button>
            </li>
          ),
        )}
      </ul>

      <h3 className={SECTION}>{t('Yêu thích', 'Favorites')}</h3>
      <ul className="mb-4 max-h-36 overflow-y-auto">
        {p.favorites.length === 0 && (
          <li className="py-1 text-xs text-white/40">
            {t(
              'Chưa có. Bấm "Yêu thích" trong bảng thông tin của một thiên thể.',
              'Nothing yet. Press "Favorite" in an object\'s details panel.',
            )}
          </li>
        )}
        {p.favorites.map((f) => (
          <li key={f.id} className="flex items-center gap-1 rounded-lg hover:bg-white/5">
            <button
              type="button"
              onClick={() => p.onGoToFavorite(f.id)}
              className="min-w-0 flex-1 rounded-lg px-2 py-1 text-left focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
            >
              <span className="block truncate text-white/85">{f.name}</span>
              <span className="block truncate text-[11px] text-white/45">{f.detail}</span>
            </button>
            <button
              type="button"
              onClick={() => p.onRemoveFavorite(f.id)}
              aria-label={`${t('Bỏ yêu thích', 'Remove favorite')} ${f.name}`}
              className={ICON_BUTTON}
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      <h3 className={SECTION}>{t('Sao lưu', 'Backup')}</h3>
      <p className="mb-2 text-[11px] text-white/45">
        {t(
          'Cài đặt, lớp hiển thị, góc nhìn, yêu thích, thời điểm mô phỏng và vị trí camera — một file JSON để mở lại trên máy khác.',
          'Settings, layers, views, favorites, simulation time and camera position — one JSON file to reopen on another device.',
        )}
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={p.onExport} className={BUTTON}>
          {t('Xuất JSON', 'Export JSON')}
        </button>
        <button type="button" onClick={() => fileInput.current?.click()} className={BUTTON}>
          {t('Nhập JSON…', 'Import JSON…')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) p.onImport(file)
          }}
        />
      </div>
    </Panel>
  )
}
