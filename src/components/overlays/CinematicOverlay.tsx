import { CINEMATIC_STOPS } from '@/engine/camera/cinematicTour'
import { PauseIcon, PlayIcon } from '@/components/toolbar/icons'
import { useCinematicStore } from '@/stores/useCinematicStore'
import { t } from '@/i18n'

const BTN =
  'flex h-8 items-center justify-center rounded-lg border border-white/15 px-2.5 text-xs text-white/80 transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none'

/**
 * Thanh điều khiển tối giản khi đang chạy Cinematic Mode: tên chặng, mô tả ngắn,
 * Tạm dừng/Tiếp tục, Chặng trước/sau và Thoát.
 */
export function CinematicOverlay() {
  const active = useCinematicStore((s) => s.active)
  const paused = useCinematicStore((s) => s.paused)
  const stopIndex = useCinematicStore((s) => s.stopIndex)
  const togglePause = useCinematicStore((s) => s.togglePause)
  const prevStop = useCinematicStore((s) => s.prevStop)
  const nextStop = useCinematicStore((s) => s.nextStop)
  const stop = useCinematicStore((s) => s.stop)

  if (!active) return null
  const current = CINEMATIC_STOPS[stopIndex] ?? CINEMATIC_STOPS[0]

  return (
    <div
      role="region"
      aria-label={t('Chế độ Cinematic', 'Cinematic Mode')}
      className="cosmos-rise fixed bottom-5 left-1/2 z-30 flex w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 flex-col gap-2 rounded-2xl border border-white/15 bg-black/75 px-4 py-3 text-white shadow-[0_8px_32px_rgba(0,0,0,0.6)] select-none"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] tracking-wider text-sky-300/90 uppercase">
            <span>Cinematic</span>
            <span className="text-white/40">
              {stopIndex + 1}/{CINEMATIC_STOPS.length}
            </span>
            {paused && <span className="text-amber-300">· {t('Tạm dừng', 'Paused')}</span>}
          </div>
          <h2 className="truncate text-sm font-semibold text-white">{current.title}</h2>
          <p className="text-xs text-white/60">{current.caption}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={prevStop}
            aria-label={t('Chặng trước', 'Previous stop')}
            title={t('Chặng trước', 'Previous stop')}
            className={BTN}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={togglePause}
            aria-label={
              paused
                ? t('Tiếp tục hành trình', 'Resume tour')
                : t('Tạm dừng hành trình', 'Pause tour')
            }
            title={paused ? t('Tiếp tục', 'Resume') : t('Tạm dừng', 'Pause')}
            className={BTN}
          >
            {paused ? <PlayIcon /> : <PauseIcon />}
          </button>
          <button
            type="button"
            onClick={nextStop}
            aria-label={t('Chặng tiếp theo', 'Next stop')}
            title={t('Chặng tiếp theo', 'Next stop')}
            className={BTN}
          >
            ›
          </button>
          <button
            type="button"
            onClick={stop}
            className={`${BTN} border-white/20 bg-white/10 text-white`}
          >
            {t('Thoát', 'Exit')} <kbd className="ml-1 text-[10px] text-white/50">ESC</kbd>
          </button>
        </div>
      </div>

      <div className="flex gap-1" aria-hidden="true">
        {CINEMATIC_STOPS.map((s, i) => (
          <span
            key={s.id}
            className={`h-0.5 flex-1 rounded-full transition-colors ${
              i === stopIndex ? 'bg-sky-300' : 'bg-white/15'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
