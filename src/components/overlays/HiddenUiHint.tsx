import { useEffect, useState } from 'react'
import { HideUiIcon } from '@/components/toolbar/icons'

/** Thời gian gợi ý hiện trước khi mờ hẳn (ms). */
const HINT_MS = 2500

interface HiddenUiHintProps {
  /** Thiết bị cảm ứng: không có phím H → gợi ý cử chỉ + nút nhỏ luôn có để hiện lại. */
  touch: boolean
  onShow: () => void
}

/**
 * Gợi ý ngắn khi vừa ẩn giao diện, rồi tự biến mất để chỉ còn không gian 3D.
 * Gắn lại (key mới) mỗi lần ẩn.
 */
export function HiddenUiHint({ touch, onShow }: HiddenUiHintProps) {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setVisible(false), HINT_MS)
    return () => clearTimeout(id)
  }, [])

  return (
    <>
      <div
        aria-live="polite"
        data-state={visible ? 'visible' : 'exiting'}
        className="cosmos-fade pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4"
      >
        <span className="rounded-full bg-black/60 px-4 py-1.5 text-center text-xs text-white/70">
          {touch ? (
            'Chạm 3 ngón hoặc nút góc phải để hiện lại giao diện'
          ) : (
            <>
              Nhấn <kbd className="font-sans font-semibold text-white">H</kbd> để hiện lại giao diện
            </>
          )}
        </span>
      </div>
      {touch && (
        <button
          type="button"
          onClick={onShow}
          aria-label="Hiện giao diện"
          className="fixed right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white/50 active:bg-white/15"
        >
          <HideUiIcon />
        </button>
      )}
    </>
  )
}
