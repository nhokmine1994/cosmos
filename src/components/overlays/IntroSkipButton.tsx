import { t } from '@/i18n'

interface IntroSkipButtonProps {
  onSkip: () => void
}

/** Nút bỏ qua hiệu ứng bay vào (spec §6.4: bỏ qua được ngay lập tức). */
export function IntroSkipButton({ onSkip }: IntroSkipButtonProps) {
  return (
    <button
      type="button"
      autoFocus
      onClick={onSkip}
      className="cosmos-rise fixed right-6 bottom-6 z-30 rounded-full border border-white/25 bg-black/45 px-5 py-2 text-xs font-medium tracking-[0.2em] text-white/80 transition hover:border-white/60 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
    >
      {t('BỎ QUA ›', 'SKIP ›')}
    </button>
  )
}
