import { useCallback } from 'react'
import { requestFullscreen, type FullscreenResult } from '@/services/fullscreen'
import { useUiStore } from '@/stores/useUiStore'

export const FULLSCREEN_TOAST_KEY = 'fullscreen'

const FALLBACK_MESSAGE: Record<Exclude<FullscreenResult, 'entered'>, string> = {
  denied: 'Trình duyệt không cho bật toàn màn hình. COSMOS đang chạy ở chế độ cửa sổ.',
  unsupported: 'Trình duyệt này không hỗ trợ toàn màn hình. COSMOS đang chạy ở chế độ cửa sổ.',
}

/** Hành động chọn chế độ hiển thị trên màn hình chào. Gắn trực tiếp vào onClick của nút. */
export function useDisplayActions() {
  const setPhase = useUiStore((s) => s.setPhase)
  const setPreference = useUiStore((s) => s.setDisplayPreference)
  const notify = useUiStore((s) => s.notify)

  /** ENTER COSMOS: gọi Fullscreen API ngay trong sự kiện click (trước mọi await). */
  const enterFullscreen = useCallback(() => {
    void requestFullscreen().then((result) => {
      // Bị từ chối / không hỗ trợ: vẫn vào app ở chế độ cửa sổ, chỉ báo nhẹ.
      if (result !== 'entered') notify(FALLBACK_MESSAGE[result], FULLSCREEN_TOAST_KEY)
    })
    setPreference('fullscreen')
    setPhase('explore')
  }, [setPhase, setPreference, notify])

  /** CONTINUE WINDOWED: vào thẳng, không đụng tới Fullscreen. */
  const continueWindowed = useCallback(() => {
    setPreference('windowed')
    setPhase('explore')
  }, [setPhase, setPreference])

  return { enterFullscreen, continueWindowed }
}
