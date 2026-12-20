import { Icon } from '@/components/toolbar/icons'
import { t } from '@/i18n'

/**
 * - corner: ngay bên trái nút kiến thức nhanh (điện thoại dọc: góc phải trên; còn lại: phải dưới);
 * - top-left: màn hình chào, lúc bay vào, Cinematic Mode (các góc khác có nút khác);
 * - sandbox: góc phải dưới, nổi trên hộp cát.
 */
export type MusicButtonPlacement = 'corner' | 'top-left' | 'sandbox'

const PLACEMENT: Record<MusicButtonPlacement, string> = {
  corner:
    'right-[4.25rem] bottom-4 z-30 phone-p:top-2 phone-p:right-[3.75rem] phone-p:bottom-auto phone-l:right-[calc(max(0.5rem,env(safe-area-inset-right))+3.25rem)] phone-l:bottom-2',
  'top-left':
    'top-[max(0.75rem,env(safe-area-inset-top))] left-[max(0.75rem,env(safe-area-inset-left))] z-40',
  sandbox:
    'right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50',
}

interface MusicButtonProps {
  on: boolean
  placement: MusicButtonPlacement
  onToggle: () => void
}

/** Nút bật/tắt nhạc nền: nốt nhạc, có gạch chéo khi tắt. */
export function MusicButton({ on, placement, onToggle }: MusicButtonProps) {
  const label = on ? t('Tắt nhạc nền', 'Turn music off') : t('Bật nhạc nền', 'Turn music on')
  return (
    <div className={`group fixed ${PLACEMENT[placement]}`}>
      <button
        type="button"
        data-music-toggle
        aria-label={label}
        onClick={onToggle}
        className={`flex h-11 w-11 touch-none items-center justify-center rounded-full border border-white/15 bg-black/60 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none ${
          on ? 'text-white/80' : 'text-white/45'
        }`}
      >
        <Icon>
          <path d="M9 17.5V6l10-2v11.5" />
          <circle cx="6.5" cy="17.5" r="2.5" />
          <circle cx="16.5" cy="15.5" r="2.5" />
          {!on && <path d="M3.5 3.5l17 17" />}
        </Icon>
      </button>
      <span
        role="tooltip"
        className={`phone:hidden pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-md border border-white/10 bg-black/85 px-2.5 py-1 text-xs whitespace-nowrap text-white/90 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 ${
          placement === 'top-left' ? 'left-full ml-16' : 'right-full mr-16'
        }`}
      >
        {label}
      </span>
    </div>
  )
}
