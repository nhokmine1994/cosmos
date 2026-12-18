import type { DataClass } from '@/types/celestial'
import { BookmarkIcon, FocusIcon } from '@/components/toolbar/icons'

export interface InspectorRow {
  label: string
  value: string
  /** Nguồn gốc dữ liệu (không có = thông tin điều hướng, vd. khoảng cách tới camera). */
  dataClass?: DataClass
}

export interface InspectorAction {
  label: string
  onClick: () => void
  /** Hành động phá huỷ (vd. Xoá) — tô đỏ nhẹ. */
  danger?: boolean
}

interface InspectorPanelProps {
  name: string
  /** vd. "Sao · Sao lùn vàng (dãy chính)". */
  subtitle: string
  rows: readonly InspectorRow[]
  description: string
  /** Tên hiển thị của từng nguồn gốc dữ liệu. */
  dataClassLabels: Record<DataClass, string>
  collapsed: boolean
  bookmarked: boolean
  onToggleCollapsed: () => void
  onClose: () => void
  onFocus: () => void
  onFollow: () => void
  onToggleBookmark: () => void
  /** Hành động riêng của đối tượng (vd. "Vào Hệ Mặt Trời", "Sửa", "Xoá"). */
  extraActions?: readonly InspectorAction[]
}

const CLASS_STYLE: Record<DataClass, string> = {
  observed: 'border-emerald-300/40 text-emerald-200',
  derived: 'border-sky-300/40 text-sky-200',
  simulated: 'border-amber-300/40 text-amber-200',
}

const BUTTON =
  'flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-white/80 transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none'

/** Inspector bên phải: thông tin đối tượng đang chọn. Chỉ hiển thị. */
export function InspectorPanel(p: InspectorPanelProps) {
  return (
    <section
      aria-label={`Thông tin: ${p.name}`}
      className="cosmos-rise phone-p:top-[3.25rem] phone-p:right-2 phone-p:left-2 phone-p:max-h-[42vh] phone-p:w-auto phone-p:max-w-none phone-l:top-2 phone-l:right-[max(0.5rem,env(safe-area-inset-right))] phone-l:max-h-[calc(100dvh-1rem)] phone-l:w-[min(20rem,40vw)] fixed top-4 right-4 z-30 flex max-h-[calc(100vh-2rem)] w-[22rem] max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-white/10 bg-black/70 text-sm text-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
    >
      <header className="flex items-start gap-2 p-4 pb-3">
        <button
          type="button"
          onClick={p.onToggleCollapsed}
          aria-expanded={!p.collapsed}
          className="min-w-0 flex-1 rounded text-left focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
        >
          <h2 className="truncate text-base font-semibold text-white">{p.name}</h2>
          <p className="truncate text-xs text-white/55">{p.subtitle}</p>
        </button>
        <button
          type="button"
          onClick={p.onToggleCollapsed}
          aria-label={p.collapsed ? 'Mở rộng thông tin' : 'Thu gọn thông tin'}
          className="rounded px-1.5 text-white/50 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
        >
          {p.collapsed ? '▾' : '▴'}
        </button>
        <button
          type="button"
          onClick={p.onClose}
          aria-label="Bỏ chọn"
          className="rounded px-1.5 text-lg leading-none text-white/50 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
        >
          ×
        </button>
      </header>

      {!p.collapsed && (
        <div className="overflow-y-auto px-4 pb-4">
          <div className="mb-3 flex flex-wrap gap-2">
            <button type="button" onClick={p.onFocus} className={BUTTON}>
              <FocusIcon /> Focus <kbd className="text-white/40">F</kbd>
            </button>
            <button type="button" onClick={p.onFollow} className={BUTTON}>
              Theo dõi
            </button>
            <button
              type="button"
              onClick={p.onToggleBookmark}
              aria-pressed={p.bookmarked}
              className={BUTTON}
            >
              <BookmarkIcon filled={p.bookmarked} />
              {p.bookmarked ? 'Đã yêu thích' : 'Yêu thích'}
            </button>
            {p.extraActions?.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={a.onClick}
                className={`${BUTTON} ${a.danger ? 'text-rose-200 hover:bg-rose-500/20' : ''}`}
              >
                {a.label}
              </button>
            ))}
          </div>

          <dl className="divide-y divide-white/5">
            {p.rows.map((r) => (
              <div key={r.label} className="flex items-baseline gap-2 py-1.5">
                <dt className="w-28 shrink-0 text-xs text-white/50">{r.label}</dt>
                <dd className="min-w-0 flex-1 text-white/85">{r.value}</dd>
                {r.dataClass && (
                  <span
                    title={`Nguồn: ${p.dataClassLabels[r.dataClass]}`}
                    className={`shrink-0 rounded border px-1 text-[10px] leading-4 ${CLASS_STYLE[r.dataClass]}`}
                  >
                    {p.dataClassLabels[r.dataClass]}
                  </span>
                )}
              </div>
            ))}
          </dl>

          <p className="mt-3 leading-relaxed text-white/70">{p.description}</p>
        </div>
      )}
    </section>
  )
}
