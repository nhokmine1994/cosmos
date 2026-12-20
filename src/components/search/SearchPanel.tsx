import { useEffect, useId, useRef, useState } from 'react'
import { SearchIcon } from '@/components/toolbar/icons'
import { t } from '@/i18n'

export interface SearchItem {
  id: string
  name: string
  /** vd. "Tinh vân · Tinh vân phát xạ". */
  detail: string
}

export interface SearchSection {
  title: string
  items: readonly SearchItem[]
  /** Nút phụ cạnh tiêu đề (vd. "Xoá lịch sử"). */
  action?: { label: string; onClick: () => void }
}

interface SearchPanelProps {
  query: string
  onQueryChange: (query: string) => void
  /** Kết quả (khi có truy vấn) hoặc gợi ý: lịch sử, phổ biến (khi ô trống). */
  sections: readonly SearchSection[]
  /** Hiện khi có truy vấn mà không khớp gì. */
  emptyText: string
  onPick: (id: string) => void
  onClose: () => void
}

/** Ô tìm kiếm nổi ở trên giữa, có gợi ý; ↑/↓ chọn, Enter mở, ESC đóng. Chỉ hiển thị. */
export function SearchPanel({
  query,
  onQueryChange,
  sections,
  emptyText,
  onPick,
  onClose,
}: SearchPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const [active, setActive] = useState(0)
  const flat = sections.flatMap((s) => s.items)
  const activeIndex = Math.min(active, Math.max(flat.length - 1, 0))

  useEffect(() => inputRef.current?.focus(), [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (flat.length === 0) return
      const d = e.key === 'ArrowDown' ? 1 : -1
      setActive((activeIndex + d + flat.length) % flat.length)
    } else if (e.key === 'Enter' && flat[activeIndex]) {
      e.preventDefault()
      onPick(flat[activeIndex].id)
    }
  }

  /** Chỉ số phẳng của mục đầu tiên trong mỗi nhóm. */
  const offsets = sections.map((_, k) =>
    sections.slice(0, k).reduce((n, s) => n + s.items.length, 0),
  )
  return (
    <section
      aria-label={t('Tìm kiếm thiên thể', 'Search objects')}
      className="cosmos-rise phone-p:top-[3.75rem] fixed top-4 left-1/2 z-40 w-[28rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-white/10 bg-black/75 text-sm text-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
    >
      <div className="flex items-center gap-2 border-b border-white/10 px-3">
        <span className="text-white/50">
          <SearchIcon />
        </span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={flat[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          aria-label={t('Tìm theo tên hoặc loại', 'Search by name or type')}
          placeholder={t(
            'Tìm sao, tinh vân, lỗ đen… (vd. Sun, Orion, tinh vân)',
            'Find stars, nebulae, black holes… (e.g. Sun, Orion, nebula)',
          )}
          className="h-11 min-w-0 flex-1 bg-transparent text-white placeholder:text-white/35 focus:outline-none"
        />
        <kbd className="text-xs text-white/35">ESC</kbd>
      </div>
      <div id={listId} role="listbox" className="max-h-[60vh] overflow-y-auto py-1">
        {query.trim() !== '' && flat.length === 0 && (
          <p className="px-3 py-3 text-white/50">{emptyText}</p>
        )}
        {sections.map((s, k) =>
          s.items.length === 0 ? null : (
            <div key={s.title} role="group" aria-label={s.title}>
              <div className="flex items-center justify-between px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-white/40 uppercase">
                {s.title}
                {s.action && (
                  <button
                    type="button"
                    onClick={s.action.onClick}
                    className="font-normal tracking-normal normal-case hover:text-white/80"
                  >
                    {s.action.label}
                  </button>
                )}
              </div>
              {s.items.map((it, j) => {
                const index = offsets[k] + j
                return (
                  <div
                    key={`${s.title}-${it.id}`}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => onPick(it.id)}
                    className={`flex cursor-pointer items-baseline justify-between gap-3 px-3 py-1.5 ${
                      index === activeIndex ? 'bg-white/10' : ''
                    }`}
                  >
                    <span className="truncate text-white/90">{it.name}</span>
                    <span className="shrink-0 truncate text-xs text-white/45">{it.detail}</span>
                  </div>
                )
              })}
            </div>
          ),
        )}
      </div>
    </section>
  )
}
