import { useCallback } from 'react'
import {
  exitFullscreen,
  isFullscreen,
  requestFullscreen,
  type FullscreenResult,
} from '@/services/fullscreen'
import { useUiStore } from '@/stores/useUiStore'

export const FULLSCREEN_TOAST_KEY = 'fullscreen'

const FALLBACK_MESSAGE: Record<Exclude<FullscreenResult, 'entered'>, string> = {
  denied:
    'Trình duyệt không cho bật toàn màn hình. COSMOS đang chạy ở chế độ cửa sổ — có thể thử lại bằng nút toàn màn hình ở thanh công cụ.',
  unsupported:
    'Trình duyệt này không hỗ trợ toàn màn hình. COSMOS đang chạy ở chế độ cửa sổ — có thể thử lại bằng nút toàn màn hình ở thanh công cụ.',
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

  /**
   * Nút Fullscreen trên toolbar: bật lại hoặc thoát. Chỉ chạy khi người dùng bấm; thoát không đụng
   * tới cảnh hay store (canvas chỉ đổi kích thước) nên trạng thái mô phỏng giữ nguyên.
   */
  const toggleFullscreen = useCallback(() => {
    if (isFullscreen()) {
      void exitFullscreen()
      return
    }
    void requestFullscreen().then((result) => {
      if (result !== 'entered') notify(FALLBACK_MESSAGE[result], FULLSCREEN_TOAST_KEY)
    })
  }, [notify])

  return { enterFullscreen, continueWindowed, toggleFullscreen }
}
