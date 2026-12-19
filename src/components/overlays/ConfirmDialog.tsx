import { useEffect, useRef } from 'react'
import { t } from '@/i18n'

interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel: string
  tone?: 'danger' | 'neutral'
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Hộp thoại xác nhận cho thao tác quan trọng (xoá, xin dùng vị trí). Nút Huỷ được focus sẵn (Enter nhầm không xoá);
 * ESC hoặc bấm ra ngoài = Huỷ.
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  useEffect(() => cancelRef.current?.focus(), [])
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onPointerDown={(e) => e.target === e.currentTarget && onCancel()}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation()
            onCancel()
          }
        }}
        className="cosmos-rise w-[22rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/15 bg-black/85 p-5 text-sm text-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
      >
        <h2 id="confirm-title" className="mb-2 text-base font-semibold text-white">
          {title}
        </h2>
        <p id="confirm-message" className="mb-4 text-white/65">
          {message}
        </p>
        <div className="flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
          >
            {t('Huỷ', 'Cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold focus-visible:ring-2 focus-visible:outline-none ${
              tone === 'danger'
                ? 'border-rose-300/50 bg-rose-500/25 text-rose-100 hover:bg-rose-500/40 focus-visible:ring-rose-300'
                : 'border-sky-300/50 bg-sky-500/25 text-sky-100 hover:bg-sky-500/40 focus-visible:ring-sky-300'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
