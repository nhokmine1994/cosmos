import { t } from '@/i18n'

interface SkyHudProps {
  place: string
  time: string
  facing: string | null
  moon: string | null
  help: string
  /** Đang là ban đêm ở chỗ đứng (nút nhảy thời gian đổi chiều). */
  night: boolean
  atMyLocation: boolean
  onJump: () => void
  onMyLocation: () => void
  /** Nhìn xuống đất lại (như ESC, cho màn hình cảm ứng). */
  onGround: () => void
}

const BUTTON =
  'h-9 rounded-lg px-3 whitespace-nowrap text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none pointer-coarse:h-11'

/** Thanh thông tin khi ngửa lên trời: ở đâu, mấy giờ, nhìn hướng nào. */
export function SkyHud(p: SkyHudProps) {
  return (
    <section
      aria-label={t('Ngắm trời từ mặt đất', 'Sky from the ground')}
      className="cosmos-rise phone-p:top-15 phone-p:right-2 phone-p:left-2 phone-p:max-w-none phone-l:top-2 phone-l:left-[max(0.5rem,env(safe-area-inset-left))] phone-l:max-w-72 fixed top-4 left-4 z-30 max-w-sm rounded-2xl border border-white/10 bg-black/70 p-3 text-xs text-white/75"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-white">{p.place}</h2>
        <span className="whitespace-nowrap text-white/85 tabular-nums">{p.time}</span>
      </div>
      <p className="mt-1 min-h-4 tabular-nums">{p.facing}</p>
      <p className="min-h-4 tabular-nums">{p.moon}</p>
      <p className="phone-l:hidden mt-1 text-white/50">{p.help}</p>
      <div className="mt-2 -mb-1 -ml-1 flex flex-wrap items-center gap-1">
        <button type="button" onClick={p.onJump} className={BUTTON}>
          {p.night ? t('Tới ngày', 'Go to day') : t('Tới đêm', 'Go to night')}
        </button>
        {!p.atMyLocation && (
          <button type="button" onClick={p.onMyLocation} className={BUTTON}>
            {t('Vị trí của tôi', 'My location')}
          </button>
        )}
        <button type="button" onClick={p.onGround} className={`${BUTTON} ml-auto bg-white/15`}>
          {t('Về mặt đất', 'Back to ground')}
        </button>
      </div>
    </section>
  )
}
