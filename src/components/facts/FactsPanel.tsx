import { useState, type KeyboardEvent } from 'react'
import { t } from '@/i18n'

export interface FactItem {
  id: string
  question: string
  answer: string
  sources: readonly { name: string; url: string }[]
}

interface FactsPanelProps {
  /** Đổi khi sang nơi khác: danh sách về đầu, không chủ đề nào mở. */
  placeKey: string
  placeName: string
  items: readonly FactItem[]
  onClose: () => void
}

const FOCUS = 'focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none'

/** Enter / Space là để bấm nút trong bảng, không phải thao tác camera. */
function keepButtonKeys(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ' ') e.stopPropagation()
}

function Topic({ item, open, onToggle }: { item: FactItem; open: boolean; onToggle: () => void }) {
  return (
    <li className="border-t border-white/10 first:border-t-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`fact-${item.id}`}
        onClick={onToggle}
        className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/10 ${FOCUS} ${open ? 'font-medium text-white' : 'text-white/85'}`}
      >
        <span className="min-w-0 flex-1 text-pretty">{item.question}</span>
        <span aria-hidden className="shrink-0 text-white/50">
          {open ? '−' : '+'}
        </span>
      </button>
      <div id={`fact-${item.id}`} hidden={!open} className="px-2 pt-0.5 pb-3">
        <p className="leading-relaxed text-pretty text-white/80">{item.answer}</p>
        <p className="mt-2 text-xs text-white/55">
          {t('Nguồn', 'Source')}:{' '}
          {item.sources.map((s, i) => (
            <span key={s.url}>
              {i > 0 && ' · '}
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className={`rounded underline decoration-white/30 underline-offset-2 hover:text-white ${FOCUS}`}
              >
                {s.name}
              </a>
            </span>
          ))}
        </p>
      </div>
    </li>
  )
}

function TopicList({ items }: { items: readonly FactItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null)
  return (
    <ul className="min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:rgb(255_255_255/0.25)_transparent] overflow-y-auto overscroll-contain px-2 pb-2">
      {items.map((it) => (
        <Topic
          key={it.id}
          item={it}
          open={it.id === openId}
          onToggle={() => setOpenId(it.id === openId ? null : it.id)}
        />
      ))}
    </ul>
  )
}

/**
 * Danh sách chủ đề của nơi đang xem: chọn câu nào thì câu trả lời mở ngay dưới câu đó. Chỉ hiển thị.
 * Điện thoại dọc: bottom sheet; còn lại: phía trên nút ở góc phải dưới.
 */
export function FactsPanel({ placeKey, placeName, items, onClose }: FactsPanelProps) {
  return (
    <section
      aria-label={t('Kiến thức nhanh', 'Quick facts')}
      onKeyDown={keepButtonKeys}
      className="cosmos-rise phone-p:right-2 phone-p:bottom-(--ui-bottom) phone-p:left-2 phone-p:max-h-[58vh] phone-p:w-auto phone-p:max-w-none phone-l:top-2 phone-l:right-[max(0.5rem,env(safe-area-inset-right))] phone-l:bottom-15 phone-l:max-h-none phone-l:w-[min(21rem,46vw)] fixed right-4 bottom-18 z-30 flex max-h-[min(36rem,calc(100dvh-5.5rem))] w-[22rem] max-w-[calc(100vw-2rem)] touch-pan-y flex-col rounded-2xl border border-white/10 bg-neutral-950 text-sm text-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
    >
      <header className="flex items-start gap-2 py-3 pr-2 pl-4">
        <div className="min-w-0 flex-1" aria-live="polite">
          <h2 className="text-xs font-semibold tracking-[0.2em] text-white/60 uppercase">
            {t('Kiến thức nhanh', 'Quick facts')}
          </h2>
          <p className="truncate text-base font-semibold text-white">{placeName}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Đóng kiến thức nhanh', 'Close quick facts')}
          className={`flex h-8 w-8 items-center justify-center rounded text-lg leading-none text-white/60 hover:text-white pointer-coarse:h-11 pointer-coarse:w-11 ${FOCUS}`}
        >
          ×
        </button>
      </header>
      <TopicList key={placeKey} items={items} />
    </section>
  )
}
