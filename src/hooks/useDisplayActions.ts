import { useCallback } from 'react'
import { requestFullscreen } from '@/services/fullscreen'
import { useUiStore } from '@/stores/useUiStore'

/** Hành động chọn chế độ hiển thị trên màn hình chào. Gắn trực tiếp vào onClick của nút. */
export function useDisplayActions() {
  const setPhase = useUiStore((s) => s.setPhase)

  /** ENTER COSMOS: gọi Fullscreen API ngay trong sự kiện click (trước mọi await). */
  const enterFullscreen = useCallback(() => {
    void requestFullscreen()
    setPhase('explore')
  }, [setPhase])

  const continueWindowed = useCallback(() => {
    setPhase('explore')
  }, [setPhase])

  return { enterFullscreen, continueWindowed }
}
