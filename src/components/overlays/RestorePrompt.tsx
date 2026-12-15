interface RestorePromptProps {
  /** vd. "Hệ Mặt Trời · Sao Mộc · 15/12/2026". */
  where: string
  /** vd. "2 giờ trước". */
  when: string
  onRestore: () => void
  onDismiss: () => void
}

/** Hỏi có khôi phục phiên trước không. Chỉ hiển thị. */
export function RestorePrompt({ where, when, onRestore, onDismiss }: RestorePromptProps) {
  return (
    <section
      role="region"
      aria-label="Khôi phục phiên trước"
      className="cosmos-rise fixed top-4 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-4 rounded-2xl border border-white/10 bg-black/75 px-4 py-3 text-sm text-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
    >
      <div className="min-w-0">
        <p className="font-medium text-white">Khôi phục phiên trước?</p>
        <p className="truncate text-xs text-white/55">
          {where} · {when}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={onRestore}
          className="rounded-lg bg-sky-400/90 px-3 py-1.5 text-xs font-medium text-black hover:bg-sky-300 focus-visible:ring-2 focus-visible:ring-sky-200 focus-visible:outline-none"
        >
          Khôi phục
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/75 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
        >
          Bắt đầu mới
        </button>
      </div>
    </section>
  )
}
