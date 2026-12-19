import { t } from '@/i18n'

interface MyLocationPinProps {
  accuracyM: number
  /** Vòng lặp frame ghi vị trí (transform) và `data-visible` thẳng vào phần tử này. */
  register: (el: HTMLElement | null) => void
  onClear: () => void
}

function accuracyText(m: number): string {
  return m >= 1000 ? `±${Math.round(m / 1000)} km` : `±${Math.round(m)} m`
}

/** Dấu vị trí người dùng trên Trái Đất: chấm xanh + nhãn có nút xoá. */
export function MyLocationPin({ accuracyM, register, onClear }: MyLocationPinProps) {
  return (
    <div
      ref={register}
      data-visible="false"
      data-testid="my-location-pin"
      className="pointer-events-none fixed top-0 left-0 z-10 data-[visible=false]:hidden"
    >
      <span className="absolute -top-2 -left-2 h-4 w-4 rounded-full border-2 border-white bg-sky-500 shadow-[0_0_0_6px_rgba(56,189,248,0.3)]" />
      <span className="absolute top-3 left-0 flex -translate-x-1/2 items-center rounded-full border border-white/15 bg-black/75 pl-2.5 text-xs whitespace-nowrap text-white/90">
        {t('Vị trí của bạn', 'Your location')}
        <span className="ml-1.5 text-white/50">{accuracyText(accuracyM)}</span>
        <button
          type="button"
          onClick={onClear}
          aria-label={t('Xoá dấu vị trí', 'Remove location mark')}
          className="pointer-events-auto grid h-7 w-7 place-items-center rounded-full text-white/60 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none pointer-coarse:h-10 pointer-coarse:w-10"
        >
          ×
        </button>
      </span>
    </div>
  )
}
