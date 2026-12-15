import { lazy, Suspense } from 'react'
import { useUiStore } from '@/stores/useUiStore'

// Chỉ nạp r3f-perf khi chạy dev; bản build production loại bỏ hoàn toàn nhánh này.
const Perf = import.meta.env.DEV
  ? lazy(() => import('r3f-perf').then((m) => ({ default: m.Perf })))
  : null

/** Bảng đo FPS / GPU / draw calls, chỉ hiển thị ở môi trường dev. */
export function DevPerf() {
  // Bảng kỹ thuật không hiện trên màn hình chào / lúc bay vào / khi ẩn giao diện.
  const visible = useUiStore((s) => s.phase === 'explore' && !s.uiHidden)
  if (!Perf || !visible) return null
  return (
    <Suspense fallback={null}>
      <Perf position="top-left" minimal />
    </Suspense>
  )
}
