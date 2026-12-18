import { useLayoutEffect, useSyncExternalStore } from 'react'

/**
 * Bố cục giao diện theo kích thước cửa sổ:
 * - desktop: máy tính và tablet (bố cục gốc);
 * - portrait: điện thoại cầm dọc (toolbar ở đáy, bảng dạng bottom sheet);
 * - landscape: điện thoại cầm ngang (toolbar dọc cuộn được, bảng cao hết màn hình).
 */
export type UiLayout = 'desktop' | 'portrait' | 'landscape'

/** Cạnh ngắn dưới mức này = điện thoại. */
export const COMPACT_SHORT_SIDE_PX = 560
/** Hoặc chiều rộng dưới mức này (cửa sổ desktop hẹp). */
export const COMPACT_WIDTH_PX = 640

export function layoutFor(width: number, height: number): UiLayout {
  const compact = Math.min(width, height) < COMPACT_SHORT_SIDE_PX || width < COMPACT_WIDTH_PX
  if (!compact) return 'desktop'
  return width > height ? 'landscape' : 'portrait'
}

function readLayout(): UiLayout {
  return typeof window === 'undefined'
    ? 'desktop'
    : layoutFor(window.innerWidth, window.innerHeight)
}

const COARSE_QUERY = '(pointer: coarse)'

function readCoarse(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(COARSE_QUERY).matches
}

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange)
  window.addEventListener('orientationchange', onChange)
  const mq = window.matchMedia?.(COARSE_QUERY)
  mq?.addEventListener?.('change', onChange)
  return () => {
    window.removeEventListener('resize', onChange)
    window.removeEventListener('orientationchange', onChange)
    mq?.removeEventListener?.('change', onChange)
  }
}

/** Bố cục hiện tại (render lại khi xoay máy / đổi cỡ cửa sổ). */
export function useLayout(): UiLayout {
  return useSyncExternalStore(subscribe, readLayout, () => 'desktop')
}

/** Con trỏ chính là ngón tay (điện thoại, tablet). */
export function useCoarsePointer(): boolean {
  return useSyncExternalStore(subscribe, readCoarse, () => false)
}

/**
 * Ghi bố cục lên `<html data-layout>` để CSS (biến thể `phone:`, `phone-p:`, `phone-l:` trong
 * index.css) đổi vị trí các bảng mà không cần JS trong từng component.
 */
export function useLayoutAttribute() {
  const layout = useLayout()
  useLayoutEffect(() => {
    document.documentElement.dataset.layout = layout
  }, [layout])
  return layout
}
