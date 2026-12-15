import { useCallback } from 'react'
import { requestFullscreen } from '@/services/fullscreen'
import { useUiStore } from '@/stores/useUiStore'

/** Hành động chọn chế độ hiển thị trên màn hình chào. Gắn trực tiếp vào onClick của nút. */
export function useDisplayActions() {
  const setPhase = useUiStore((s) => s.setPhase)
  const setPreference = useUiStore((s) => s.setDisplayPreference)

  /** ENTER COSMOS: gọi Fullscreen API ngay trong sự kiện click (trước mọi await). */
  const enterFullscreen = useCallback(() => {
    void requestFullscreen()
    setPreference('fullscreen')
    setPhase('explore')
  }, [setPhase, setPreference])

  /** CONTINUE WINDOWED: vào thẳng, không đụng tới Fullscreen. */
  const continueWindowed = useCallback(() => {
    setPreference('windowed')
    setPhase('explore')
  }, [setPhase, setPreference])

  return { enterFullscreen, continueWindowed }
}
