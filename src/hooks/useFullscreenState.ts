import { useSyncExternalStore } from 'react'
import { isFullscreen, onFullscreenChange } from '@/services/fullscreen'

/** true khi trang đang ở chế độ Fullscreen (cập nhật cả khi người dùng nhấn ESC). */
export function useFullscreenState(): boolean {
  return useSyncExternalStore(onFullscreenChange, isFullscreen, () => false)
}
