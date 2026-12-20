import type { Ref } from 'react'
import { t } from '@/i18n'
import type { Place } from '@/features/facts'
import { PlaceIcon } from './PlaceIcon'

interface FactsButtonProps {
  ref: Ref<HTMLButtonElement>
  place: Place
  placeName: string
  open: boolean
  onToggle: () => void
}

/**
 * Nút nhỏ ở góc màn hình, biểu tượng đổi theo nơi đang xem. Điện thoại dọc: góc phải trên, xa
 * toolbar và thanh thời gian; còn lại: góc phải dưới.
 */
export function FactsButton({ ref, place, placeName, open, onToggle }: FactsButtonProps) {
  const label = `${t('Kiến thức nhanh', 'Quick facts')}: ${placeName}`
  return (
    <div className="group phone-p:top-2 phone-p:right-2 phone-p:bottom-auto phone-l:right-[max(0.5rem,env(safe-area-inset-right))] phone-l:bottom-2 fixed right-4 bottom-4 z-30">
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
      {!open && (
        <span
          role="tooltip"
          className="phone:hidden pointer-events-none absolute top-1/2 right-full mr-3 -translate-y-1/2 rounded-md border border-white/10 bg-black/85 px-2.5 py-1 text-xs whitespace-nowrap text-white/90 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100"
        >
          {label}
        </span>
      )}
    </div>
  )
}
