import { Icon } from '@/components/toolbar/icons'
import type { MusicButtonPlacement } from '@/components/audio/MusicButton'
import { t } from '@/i18n'

/** Luôn ngay cạnh nút nhạc, phía trong màn hình (xem MusicButton). */
const PLACEMENT: Record<MusicButtonPlacement, string> = {
  corner:
    'right-[7.5rem] bottom-4 z-30 phone-p:top-2 phone-p:right-[7rem] phone-p:bottom-auto phone-l:right-[calc(max(0.5rem,env(safe-area-inset-right))+6.5rem)] phone-l:bottom-2',
  'top-left':
    'top-[max(0.75rem,env(safe-area-inset-top))] left-[calc(max(0.75rem,env(safe-area-inset-left))+3.25rem)] z-40',
  sandbox:
    'right-[calc(max(0.75rem,env(safe-area-inset-right))+3.25rem)] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50',
}

interface PhotoButtonProps {
  placement: MusicButtonPlacement
  /** Tên phím tắt đang gán. */
  shortcut: string
  onShoot: () => void
}

/** Nút máy ảnh: chụp cảnh đang nhìn. */
export function PhotoButton({ placement, shortcut, onShoot }: PhotoButtonProps) {
  const label = t('Chụp ảnh', 'Take a photo')
  return (
    <div className={`group fixed ${PLACEMENT[placement]}`}>
      <button
        type="button"
        data-photo-button
        aria-label={label}
        onClick={onShoot}
        className="flex h-11 w-11 touch-none items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/80 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
      >
        <Icon>
          <path d="M4 8h3.2l1.6-2.5h6.4L16.8 8H20a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
          <circle cx="12" cy="13.4" r="3.6" />
        </Icon>
      </button>
      <span
        role="tooltip"
        className={`phone:hidden pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-md border border-white/10 bg-black/85 px-2.5 py-1 text-xs whitespace-nowrap text-white/90 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 ${
          placement === 'top-left' ? 'left-full ml-3' : 'right-full mr-3'
        }`}
      >
        {label} <kbd className="ml-1 font-sans text-white/50 pointer-coarse:hidden">{shortcut}</kbd>
      </span>
    </div>
  )
}
