import { useCallback } from 'react'
import {
  exitFullscreen,
  isFullscreen,
  requestFullscreen,
  type FullscreenResult,
} from '@/services/fullscreen'
import { useUiStore } from '@/stores/useUiStore'
import { t } from '@/i18n'

export const FULLSCREEN_TOAST_KEY = 'fullscreen'

function fallbackMessage(result: Exclude<FullscreenResult, 'entered'>): string {
  return result === 'denied'
    ? t(
        'Trình duyệt không cho bật toàn màn hình. COSMOS đang chạy ở chế độ cửa sổ — có thể thử lại bằng nút toàn màn hình ở thanh công cụ.',
        'The browser blocked fullscreen. COSMOS is running windowed — you can retry with the fullscreen button on the toolbar.',
      )
    : t(
        'Trình duyệt này không hỗ trợ toàn màn hình. COSMOS đang chạy ở chế độ cửa sổ — có thể thử lại bằng nút toàn màn hình ở thanh công cụ.',
        'This browser does not support fullscreen. COSMOS is running windowed — you can retry with the fullscreen button on the toolbar.',
      )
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
      if (result !== 'entered') notify(fallbackMessage(result), FULLSCREEN_TOAST_KEY)
    })
    setPreference('fullscreen')
    setPhase('intro')
  }, [setPhase, setPreference, notify])

  /** CONTINUE WINDOWED: vào thẳng, không đụng tới Fullscreen. */
  const continueWindowed = useCallback(() => {
    setPreference('windowed')
    setPhase('intro')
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
      if (result !== 'entered') notify(fallbackMessage(result), FULLSCREEN_TOAST_KEY)
    })
  }, [notify])

  return { enterFullscreen, continueWindowed, toggleFullscreen }
}
