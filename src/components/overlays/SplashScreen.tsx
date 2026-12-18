import type { PresenceState } from '@/hooks/usePresence'
import type { DisplayPreference } from '@/stores/useUiStore'
import { CosmosLogo } from './CosmosLogo'
import { t } from '@/i18n'

interface SplashScreenProps {
  state: PresenceState
  /** Lựa chọn lần trước: nút tương ứng được focus sẵn (Enter để vào). */
  preferred: DisplayPreference | null
  onEnterFullscreen: () => void
  onContinueWindowed: () => void
  language: 'vi' | 'en'
  onLanguageChange: (language: 'vi' | 'en') => void
}

/**
 * Màn hình chào (spec §3.3): logo, tiêu đề, mô tả, hai nút. Nền là cảnh 3D thật phía sau
 * (camera tự trôi) nên không tốn thêm render. Không dùng backdrop-filter: lớp phủ toàn màn hình
 * trên canvas vẽ lại mỗi frame sẽ bắt GPU làm mờ mỗi frame.
 */
export function SplashScreen({
  state,
  preferred,
  onEnterFullscreen,
  onContinueWindowed,
  language,
  onLanguageChange,
}: SplashScreenProps) {
  return (
    <div
      data-state={state}
      className="cosmos-fade phone-l:justify-center phone-l:pb-0 fixed inset-0 z-40 flex flex-col items-center justify-end pb-[12vh] text-white select-none"
      style={{
        background:
          'radial-gradient(ellipse at 50% 72%, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.35) 40%, rgba(0,0,0,0) 70%), linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0) 45%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="splash-title"
      aria-describedby="splash-desc"
    >
      <div
        role="radiogroup"
        aria-label={t('Ngôn ngữ', 'Language')}
        className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] flex overflow-hidden rounded-full border border-white/20 bg-black/40 text-xs"
      >
        {(['vi', 'en'] as const).map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            lang={l}
            aria-checked={language === l}
            onClick={() => onLanguageChange(l)}
            className={`px-3 py-1.5 tracking-wider transition-colors focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none focus-visible:ring-inset pointer-coarse:py-2.5 ${
              language === l ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
            }`}
          >
            {l === 'vi' ? 'Tiếng Việt' : 'English'}
          </button>
        ))}
      </div>
      <div className="cosmos-rise phone-l:gap-1.5 flex flex-col items-center gap-3 px-6 text-center">
        <div className="flex items-center gap-3">
          <CosmosLogo className="cosmos-glow h-12 w-12" />
          <span className="text-lg font-semibold tracking-[0.55em] text-white/90">COSMOS</span>
        </div>
        <h1
          id="splash-title"
          className="phone-l:mt-1 phone-l:text-3xl mt-4 text-4xl font-extralight tracking-[0.22em] text-white sm:text-5xl md:text-6xl"
        >
          ENTER THE UNIVERSE
        </h1>
        <p id="splash-desc" className="text-base font-light tracking-wide text-white/70 sm:text-lg">
          Explore the galaxy beyond your imagination.
        </p>

        <div className="phone-l:mt-3 mt-8 flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
          <button
            type="button"
            autoFocus={preferred !== 'windowed'}
            onClick={onEnterFullscreen}
            className="min-w-56 rounded-full border border-white/70 bg-white/90 px-8 py-3 text-sm font-semibold tracking-[0.25em] text-black shadow-[0_0_32px_rgba(170,200,255,0.35)] transition hover:bg-white hover:shadow-[0_0_44px_rgba(170,200,255,0.55)] focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none"
          >
            ENTER COSMOS
          </button>
          <button
            type="button"
            autoFocus={preferred === 'windowed'}
            onClick={onContinueWindowed}
            className="min-w-56 rounded-full border border-white/30 bg-black/30 px-8 py-3 text-sm font-medium tracking-[0.25em] text-white/85 transition hover:border-white/60 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
          >
            CONTINUE WINDOWED
          </button>
        </div>
        <p className="mt-2 text-xs text-white/45">
          {t(
            'Khuyến nghị dùng toàn màn hình để trải nghiệm trọn vẹn · Có thể bật/tắt bất cứ lúc nào',
            'Fullscreen is recommended for the full experience · You can toggle it any time',
          )}
        </p>
      </div>
    </div>
  )
}
