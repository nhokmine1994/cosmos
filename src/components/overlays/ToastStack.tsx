import { useEffect } from 'react'
import { useUiStore, type Toast } from '@/stores/useUiStore'
import { t } from '@/i18n'

/** Thời gian hiện một thông báo (ms). */
const TOAST_MS = 6000

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useUiStore((s) => s.dismissToast)
  useEffect(() => {
    const id = setTimeout(() => dismiss(toast.id), TOAST_MS)
    return () => clearTimeout(id)
  }, [toast.id, dismiss])

  return (
    <div className="cosmos-rise pointer-events-auto flex w-max max-w-[min(90vw,34rem)] items-start gap-3 rounded-xl border border-white/15 bg-black/70 px-4 py-2.5 text-sm text-white/85 shadow-lg">
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        aria-label={t('Đóng thông báo', 'Dismiss notification')}
        className="-mr-1 rounded px-1 text-white/50 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
      >
        ×
      </button>
    </div>
  )
}

/** Thông báo nhẹ ở giữa phía trên, không chặn thao tác với cảnh. */
export function ToastStack() {
  const toasts = useUiStore((s) => s.toasts)
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  )
}
