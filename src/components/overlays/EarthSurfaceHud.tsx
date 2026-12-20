import { t } from '@/i18n'

interface EarthSurfaceHudProps {
  /** Vd. "21,03° B · 105,85° Đ". */
  coordinates: string
  /** Vd. "Cao 12,4 km". */
  altitude: string
  status: string | null
  tilted: boolean
  onToggleTilt: () => void
  onNorth: () => void
  /** Đứng xuống đất tại điểm này, ngửa lên nhìn trời. */
  onSky: () => void
  /** Góc xoay của la bàn (độ). */
  heading: number
}

const BUTTON =
  'flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs whitespace-nowrap text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none aria-pressed:bg-white/20 aria-pressed:text-white pointer-coarse:h-10'

/** Thanh nhỏ khi ở gần mặt đất: toạ độ, độ cao, nghiêng 3D, hướng Bắc. */
export function EarthSurfaceHud(p: EarthSurfaceHudProps) {
  return (
    <section
      aria-label={t('Góc nhìn mặt đất', 'Ground view')}
      className="pointer-events-auto flex w-fit items-center gap-1 rounded-xl border border-white/10 bg-black/70 py-1 pr-1 pl-3 text-xs text-white/80"
    >
      <div className="mr-1 leading-tight whitespace-nowrap tabular-nums">
        <div className="text-white">{p.altitude}</div>
        <div className="text-white/55">{p.coordinates}</div>
        {p.status && (
          <div role="status" className="text-amber-200/90">
            {p.status}
          </div>
        )}
      </div>
      <button type="button" aria-pressed={p.tilted} onClick={p.onToggleTilt} className={BUTTON}>
        {t('Nghiêng 3D', '3D tilt')}
      </button>
      <button
        type="button"
        onClick={p.onNorth}
        aria-label={t('Quay về hướng Bắc', 'Face north')}
        title={t('Quay về hướng Bắc', 'Face north')}
        className={BUTTON}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          aria-hidden="true"
          style={{ transform: `rotate(${-p.heading}deg)` }}
        >
          <path d="M12 2l4 10H8z" fill="#f87171" />
          <path d="M12 22l4-10H8z" fill="currentColor" opacity="0.6" />
        </svg>
        {t('Bắc', 'N')}
      </button>
      <button
        type="button"
        onClick={p.onSky}
        title={t('Đứng tại đây và ngửa lên nhìn trời', 'Stand here and look up at the sky')}
        className={`${BUTTON} bg-white/10`}
      >
        {t('Ngắm trời', 'Look up')}
      </button>
    </section>
  )
}
