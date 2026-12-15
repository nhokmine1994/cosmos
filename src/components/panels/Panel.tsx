import type { ReactNode } from 'react'

interface PanelProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/** Khung bảng nổi cạnh toolbar. Đóng bằng nút × hoặc ESC (xem useUiShortcuts). */
export function Panel({ title, onClose, children }: PanelProps) {
  return (
    <section
      aria-label={title}
      className="cosmos-rise fixed top-1/2 left-20 z-30 w-80 max-w-[calc(100vw-6rem)] -translate-y-1/2 rounded-2xl border border-white/10 bg-black/70 p-4 text-sm text-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
    >
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-[0.2em] text-white/60 uppercase">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Đóng ${title}`}
          className="rounded px-1.5 text-lg leading-none text-white/50 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
        >
          ×
        </button>
      </header>
      {children}
    </section>
  )
}
