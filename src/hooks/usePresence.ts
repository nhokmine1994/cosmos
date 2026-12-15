import { useEffect, useState } from 'react'

export type PresenceState = 'entering' | 'visible' | 'exiting'

/**
 * Giữ một phần tử trong DOM thêm `exitMs` sau khi `visible` thành false để chạy hiệu ứng thoát.
 * Trả về `mounted` (có render hay không) và `state` (gắn vào data-state để CSS chọn animation).
 */
export function usePresence(visible: boolean, exitMs: number) {
  const [mounted, setMounted] = useState(visible)
  const [state, setState] = useState<PresenceState>(visible ? 'visible' : 'exiting')

  // Điều chỉnh state theo prop ngay trong render (mẫu "adjusting state when a prop changes").
  const [prevVisible, setPrevVisible] = useState(visible)
  if (visible !== prevVisible) {
    setPrevVisible(visible)
    if (visible) {
      setMounted(true)
      setState('entering')
    } else {
      setState('exiting')
    }
  }

  useEffect(() => {
    if (state === 'entering') {
      // Một frame ở trạng thái "entering" để CSS transition có điểm xuất phát.
      const id = requestAnimationFrame(() => setState('visible'))
      return () => cancelAnimationFrame(id)
    }
    if (state === 'exiting') {
      const id = setTimeout(() => setMounted(false), exitMs)
      return () => clearTimeout(id)
    }
  }, [state, exitMs])

  return { mounted, state }
}
