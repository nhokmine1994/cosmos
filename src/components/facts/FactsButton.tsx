import type { Ref } from 'react'
import { t } from '@/i18n'
import type { Place } from '@/features/facts'
import { PlaceIcon } from './PlaceIcon'

interface FactsButtonProps {
  ref: Ref<HTMLButtonElement>
  place: Place
  placeName: string
  open: boolean
  /** Vòng sáng quanh nút. */
  spotlight: boolean
  /** Gợi ý ngắn cạnh nút (một lần, tự ẩn, không nhận chạm). */
  hint: boolean
  onToggle: () => void
}

/**
 * Nút nhỏ ở góc màn hình, biểu tượng đổi theo nơi đang xem. Điện thoại dọc: góc phải trên, xa
 * toolbar và thanh thời gian; còn lại: góc phải dưới.
 */
export function FactsButton({
  ref,
  place,
  placeName,
  open,
  spotlight,
  hint,
  onToggle,
}: FactsButtonProps) {
  const label = `${t('Kiến thức nhanh', 'Quick facts')}: ${placeName}`
  return (
    <div className="group phone-p:top-2 phone-p:right-2 phone-p:bottom-auto phone-l:right-[max(0.5rem,env(safe-area-inset-right))] phone-l:bottom-2 fixed right-4 bottom-4 z-30">
      {spotlight && !open && (
        <span aria-hidden data-spotlight className="pointer-events-none absolute inset-0">
          <span className="absolute -inset-1 rounded-full border-2 border-sky-300" />
          <span className="cosmos-ping absolute -inset-1 rounded-full border-2 border-sky-300" />
        </span>
      )}
      <button
        ref={ref}
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={onToggle}
        className={`relative flex h-11 w-11 touch-none items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none ${
          open
            ? 'border-white/30 bg-neutral-700 text-white'
            : 'border-white/15 bg-black/60 text-white/80 hover:bg-neutral-800 hover:text-white'
        }`}
      >
        <PlaceIcon place={place} />
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-sky-300 text-[11px] leading-none font-bold text-black"
        >
          ?
        </span>
      </button>
      <p role="status" className="pointer-events-none contents">
        {hint && (
          <span className="cosmos-rise phone-p:top-full phone-p:bottom-auto phone-p:mt-3 phone-p:mb-0 pointer-events-none absolute right-0 bottom-full mb-3 w-56 rounded-xl border border-sky-300/40 bg-neutral-950 px-3 py-2 text-sm text-pretty text-white/90 shadow-lg">
            {t(
              'Kiến thức nhanh: bấm nút này để tìm hiểu nơi bạn đang xem.',
              'Quick facts: press this button to learn about the place you are viewing.',
            )}
          </span>
        )}
      </p>
      {!open && (
        <span
          role="tooltip"
          className="phone:hidden pointer-events-none absolute top-1/2 right-full mr-[7.25rem] -translate-y-1/2 rounded-md border border-white/10 bg-black/85 px-2.5 py-1 text-xs whitespace-nowrap text-white/90 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100"
        >
          {label}
        </span>
      )}
    </div>
  )
}
