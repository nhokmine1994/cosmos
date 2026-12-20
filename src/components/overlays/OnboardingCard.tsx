import type { KeyboardEvent } from 'react'
import type { ControlHint } from '@/features/onboarding'
import { t } from '@/i18n'

interface OnboardingCardProps {
  step: number
  count: number
  title: string
  body: string
  hints: readonly ControlHint[]
  /** Dòng chỉ vào nút ? (chỉ ở chặng giới thiệu nút đó). */
  factsHint?: string
  onBack: () => void
  onNext: () => void
  onSkip: () => void
}

const FOCUS = 'focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none'

/** Điện thoại dọc, màn hình ngắn: chữ gọn hơn để thẻ không che vật thể ở giữa màn hình. */
const SHORT =
  'phone-p:[@media(max-height:640px)]:text-[13px] phone-p:[@media(max-height:640px)]:leading-snug'

/** Enter / Space là để bấm nút trên thẻ, không phải thao tác camera (sẽ làm dừng chuyến bay). */
function keepButtonKeys(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ' ') e.stopPropagation()
}

/**
 * Thẻ giới thiệu: một chặng, vài thao tác, Quay lại / Tiếp / Bỏ qua. Chỉ hiển thị.
 * Không che cảnh và không chặn thao tác 3D: máy tính và điện thoại dọc ở đáy, điện thoại ngang
 * ở cạnh trái. Luôn chừa chỗ của nút nhạc nền và nút kiến thức nhanh (góc phải).
 */
export function OnboardingCard(p: OnboardingCardProps) {
  const last = p.step === p.count - 1
  return (
    <section
      role="dialog"
      aria-labelledby="onboarding-title"
      aria-describedby="onboarding-body"
      onKeyDown={keepButtonKeys}
      className="cosmos-rise phone-p:inset-x-2 phone-p:bottom-[max(0.5rem,env(safe-area-inset-bottom))] phone-p:w-auto phone-l:inset-x-auto phone-l:top-2 phone-l:left-[max(0.5rem,env(safe-area-inset-left))] phone-l:bottom-2 phone-l:w-[min(20rem,44vw)] fixed inset-x-0 bottom-6 z-30 mx-auto flex max-h-[calc(100dvh-1rem)] w-[min(34rem,calc(100vw-21.5rem))] flex-col rounded-2xl border border-white/15 bg-black/75 text-white shadow-[0_8px_32px_rgba(0,0,0,0.6)] select-none"
    >
      <div aria-live="polite" className="min-h-0 flex-1 overflow-y-auto px-4 pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="onboarding-title" className="phone:text-lg text-xl font-semibold text-balance">
            {p.title}
          </h2>
          <p className="shrink-0 text-xs text-white/60 tabular-nums">
            {p.step + 1} / {p.count}
          </p>
        </div>
        <p
          id="onboarding-body"
          className={`mt-1 text-sm leading-relaxed text-pretty text-white/75 ${SHORT}`}
        >
          {p.body}
        </p>
        <dl className={`phone-p:mt-2 phone-p:space-y-1 mt-3 space-y-1.5 text-sm ${SHORT}`}>
          {p.hints.map((h) => (
            <div key={h.input} className="flex flex-wrap items-baseline gap-x-2.5">
              <dt className="rounded-md bg-white/15 px-2 py-0.5 text-[13px] font-medium">
                {h.input}
              </dt>
              <dd className="text-white/75">{h.action}</dd>
            </div>
          ))}
          {p.factsHint && (
            <div className="flex items-baseline gap-x-2.5">
              <dt className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-300 text-[13px] leading-none font-bold text-black">
                <span aria-hidden>?</span>
                <span className="sr-only">{t('Kiến thức nhanh', 'Quick facts')}</span>
              </dt>
              <dd className="min-w-0 text-pretty text-sky-100">{p.factsHint}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="phone-p:pt-1.5 flex items-center justify-end gap-1 p-3">
        {!last && (
          <button
            type="button"
            onClick={p.onSkip}
            className={`mr-auto min-h-11 rounded-full px-3 text-sm whitespace-nowrap text-white/60 hover:bg-white/10 hover:text-white ${FOCUS}`}
          >
            {t('Bỏ qua', 'Skip')}
          </button>
        )}
        {p.step > 0 && (
          <button
            type="button"
            onClick={p.onBack}
            className={`phone-l:px-3 min-h-11 rounded-full px-4 text-sm whitespace-nowrap text-white/80 hover:bg-white/10 hover:text-white ${FOCUS}`}
          >
            {t('Quay lại', 'Back')}
          </button>
        )}
        <button
          type="button"
          autoFocus
          onClick={p.onNext}
          className={`phone-l:px-4 min-h-11 rounded-full bg-white/90 px-6 text-sm font-semibold whitespace-nowrap text-black hover:bg-white ${FOCUS}`}
        >
          {last ? t('Khám phá ngay', 'Start exploring') : t('Tiếp', 'Next')}
        </button>
      </div>
    </section>
  )
}
