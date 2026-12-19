import type { ReactNode } from 'react'
import { t } from '@/i18n'

interface PanelProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Nút phụ cạnh tiêu đề (vd. Hoàn tác / Làm lại). */
  actions?: ReactNode
  /** Bảng rộng hơn, nội dung dài cuộn bên trong (Creation Studio). */
  wide?: boolean
}

/** Khung bảng nổi cạnh toolbar. Đóng bằng nút × hoặc ESC (xem useUiShortcuts). */
export function Panel({ title, onClose, children, actions, wide }: PanelProps) {
  return (
    <section
      aria-label={title}
      className={`cosmos-rise phone:overflow-y-auto phone-p:top-auto phone-p:right-2 phone-p:bottom-(--ui-bottom) phone-p:left-2 phone-p:max-h-[58vh] phone-p:w-auto phone-p:max-w-none phone-p:translate-y-0 phone-l:top-2 phone-l:bottom-2 phone-l:left-[calc(4.25rem+env(safe-area-inset-left))] phone-l:max-h-none phone-l:w-[min(22rem,calc(100vw-6rem))] phone-l:translate-y-0 fixed top-1/2 left-20 z-30 max-w-[calc(100vw-6rem)] -translate-y-1/2 rounded-2xl border border-white/10 bg-black/70 p-4 text-sm text-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.5)] ${
        wide
          ? 'flex max-h-[calc(100vh-2rem)] w-[23rem] flex-col'
          : 'max-h-[calc(100dvh-1rem)] w-80 [scrollbar-width:thin] [scrollbar-color:rgb(255_255_255/0.25)_transparent] overflow-y-auto'
      }`}
    >
      <header className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex-1 text-xs font-semibold tracking-[0.2em] text-white/60 uppercase">
          {title}
        </h2>
        {actions}
        <button
          type="button"
          onClick={onClose}
          aria-label={`${t('Đóng', 'Close')} ${title}`}
          className="rounded px-1.5 text-lg leading-none text-white/50 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
        >
          ×
        </button>
      </header>
      {wide ? <div className="-mr-2 min-h-0 overflow-y-auto pr-2">{children}</div> : children}
    </section>
  )
}
