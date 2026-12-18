import { useState, type ReactNode } from 'react'
import {
  FasterIcon,
  PauseIcon,
  PlayIcon,
  ResetTimeIcon,
  SlowerIcon,
} from '@/components/toolbar/icons'
import { t } from '@/i18n'

export interface RatePreset {
  id: string
  label: string
  active: boolean
  onSelect: () => void
}

interface TimelineBarProps {
  /** Ngày giờ mô phỏng đã định dạng, vd. "15/12/2026 · 16:30 UTC". */
  dateText: string
  /** Giá trị cho ô chọn ngày (YYYY-MM-DD). */
  dateValue: string
  minDate: string
  maxDate: string
  playing: boolean
  rateLabel: string
  presets: readonly RatePreset[]
  canSlower: boolean
  canFaster: boolean
  sizeExaggerated: boolean
  onTogglePlay: () => void
  onSlower: () => void
  onFaster: () => void
  onJump: (isoDate: string) => void
  onReset: () => void
  onSizeExaggeratedChange: (exaggerated: boolean) => void
  /** Điện thoại: một hàng (chạy/dừng + ngày), phần còn lại mở bằng nút ⋯. */
  compact?: boolean
}

function IconButton(p: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={p.label}
      title={p.label}
      onClick={p.onClick}
      disabled={p.disabled}
      className="grid h-9 w-9 place-items-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {p.children}
    </button>
  )
}

const CHIP =
  'rounded-md px-2 py-1 whitespace-nowrap text-xs transition-colors focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none'

/** Thanh thời gian ở đáy màn hình (Hệ Mặt Trời). Chỉ hiển thị. */
export function TimelineBar(p: TimelineBarProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const dateInput = draft ?? p.dateValue
  const showExtras = !p.compact || expanded

  return (
    <section
      aria-label={t('Thời gian mô phỏng', 'Simulation time')}
      className="cosmos-rise phone:gap-x-2 phone:px-2 phone:py-1.5 phone:text-xs phone-l:bottom-2 fixed bottom-(--ui-bottom) left-1/2 z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-2xl border border-white/10 bg-black/70 px-3 py-2 text-sm text-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
    >
      <div className="flex items-center">
        <IconButton label={t('Chậm hơn', 'Slower')} onClick={p.onSlower} disabled={!p.canSlower}>
          <SlowerIcon />
        </IconButton>
        <IconButton
          label={p.playing ? t('Tạm dừng', 'Pause') : t('Chạy', 'Play')}
          onClick={p.onTogglePlay}
        >
          {p.playing ? <PauseIcon /> : <PlayIcon />}
        </IconButton>
        <IconButton label={t('Nhanh hơn', 'Faster')} onClick={p.onFaster} disabled={!p.canFaster}>
          <FasterIcon />
        </IconButton>
      </div>

      <div className={p.compact ? 'min-w-32 text-center' : 'min-w-44 text-center'}>
        <div aria-live="off" className="font-medium text-white tabular-nums">
          {p.dateText}
        </div>
        <div className="text-xs text-white/50">{p.rateLabel}</div>
      </div>

      {p.compact && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={
            expanded
              ? t('Thu gọn thanh thời gian', 'Collapse timeline')
              : t('Thêm tuỳ chọn thời gian', 'More time options')
          }
          onClick={() => setExpanded((v) => !v)}
          className="grid h-9 w-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
        >
          {expanded ? '▾' : '⋯'}
        </button>
      )}
      {showExtras && (
        <>
          <div
            role="group"
            aria-label={t('Tốc độ', 'Speed')}
            className="flex flex-wrap justify-center gap-1"
          >
            {p.presets.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={r.active}
                onClick={r.onSelect}
                className={`${CHIP} ${r.active ? 'bg-white/20 text-white' : 'text-white/65 hover:bg-white/10'}`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <form
            className="flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault()
              if (dateInput) p.onJump(dateInput)
              setDraft(null)
            }}
          >
            <input
              type="date"
              aria-label={t('Chọn ngày', 'Pick a date')}
              value={dateInput}
              min={p.minDate}
              max={p.maxDate}
              onFocus={() => setDraft(p.dateValue)}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => setDraft(null)}
              className="h-8 rounded-md border border-white/15 bg-transparent px-2 text-xs text-white [color-scheme:dark]"
            />
            <button
              type="submit"
              onMouseDown={(e) => e.preventDefault()}
              className={`${CHIP} border border-white/15 text-white/80 hover:bg-white/10`}
            >
              {t('Tới', 'Go')}
            </button>
            <IconButton
              label={t(
                'Về hiện tại (đặt lại thời gian và tốc độ)',
                'Back to now (reset time and speed)',
              )}
              onClick={p.onReset}
            >
              <ResetTimeIcon />
            </IconButton>
          </form>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-white/70">
            <input
              type="checkbox"
              checked={p.sizeExaggerated}
              onChange={(e) => p.onSizeExaggeratedChange(e.target.checked)}
              className="h-4 w-4 accent-sky-400"
            />
            {t('Phóng to hành tinh', 'Enlarge planets')}
          </label>
        </>
      )}
    </section>
  )
}
