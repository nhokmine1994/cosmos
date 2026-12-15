import { useEffect, useState } from 'react'

/** Thời gian gợi ý hiện trước khi mờ hẳn (ms). */
const HINT_MS = 2500

/**
 * Gợi ý ngắn khi vừa ẩn giao diện, rồi tự biến mất để chỉ còn không gian 3D.
 * Gắn lại (key mới) mỗi lần ẩn.
 */
export function HiddenUiHint() {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setVisible(false), HINT_MS)
    return () => clearTimeout(id)
  }, [])

  return (
    <div
      aria-live="polite"
      data-state={visible ? 'visible' : 'exiting'}
      className="cosmos-fade pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center"
    >
      <span className="rounded-full bg-black/60 px-4 py-1.5 text-xs text-white/70">
        Nhấn <kbd className="font-sans font-semibold text-white">H</kbd> để hiện lại giao diện
      </span>
    </div>
  )
}
