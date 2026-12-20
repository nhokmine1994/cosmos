import type { ReactNode } from 'react'

interface ToolbarButtonProps {
  icon: ReactNode
  /** Tên chức năng: hiện ở tooltip và làm aria-label. */
  label: string
  /** Phím tắt hiển thị trong tooltip. */
  shortcut?: string
  /** Nút bật/tắt (vd. bảng đang mở). */
  pressed?: boolean
  onClick: () => void
}

/** Nút chỉ có icon, tooltip hiện bên phải khi di chuột hoặc focus bằng bàn phím. */
export function ToolbarButton({ icon, label, shortcut, pressed, onClick }: ToolbarButtonProps) {
  return (
    <div className="group relative shrink-0">
      <button
        type="button"
        aria-label={label}
        aria-pressed={pressed}
        aria-keyshortcuts={shortcut}
        onClick={onClick}
        className={`short-fine:h-8 tiny-fine:h-7 short-coarse:h-10 flex h-10 w-10 items-center justify-center rounded-xl transition-colors focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none pointer-coarse:h-11 pointer-coarse:w-11 ${
          pressed ? 'bg-white/20 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
        }`}
      >
        {icon}
      </button>
      <span
        role="tooltip"
        className="phone:hidden pointer-events-none absolute top-1/2 left-full z-10 ml-3 translate-x-[-4px] -translate-y-1/2 rounded-md border border-white/10 bg-black/85 px-2.5 py-1 text-xs whitespace-nowrap text-white/90 opacity-0 transition duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-has-[:focus-visible]:translate-x-0 group-has-[:focus-visible]:opacity-100"
      >
        {label}
        {shortcut && <kbd className="ml-2 font-sans text-white/45">{shortcut}</kbd>}
      </span>
    </div>
  )
}
