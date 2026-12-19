import { Panel } from './Panel'
import { t } from '@/i18n'

export interface ExoplanetSystemItem {
  id: string
  name: string
  /** vd. "7 hành tinh · 40,5 năm ánh sáng". */
  detail: string
  /** Màu sao theo nhiệt độ. */
  color: string
  /** Đang ở trong hệ này. */
  current: boolean
}

interface ExoplanetsPanelProps {
  items: readonly ExoplanetSystemItem[]
  note: string
  onPick: (id: string) => void
  onClose: () => void
}

/** Bảng danh sách hệ hành tinh xa. Chỉ hiển thị. */
export function ExoplanetsPanel({ items, note, onPick, onClose }: ExoplanetsPanelProps) {
  return (
    <Panel title={t('Hệ hành tinh xa', 'Exoplanet systems')} onClose={onClose} wide>
      <ul className="-mx-2">
        {items.map((it) => (
          <li key={it.id}>
            <button
              type="button"
              onClick={() => onPick(it.id)}
              aria-current={it.current || undefined}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none aria-[current]:bg-white/10 pointer-coarse:py-2.5"
            >
              <span
                aria-hidden
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: it.color }}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-white/90">{it.name}</span>
                <span className="block truncate text-xs text-white/50">{it.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t border-white/10 pt-3 text-xs leading-relaxed text-white/55">
        {note}
      </p>
    </Panel>
  )
}
