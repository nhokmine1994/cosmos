/**
 * Sự kiện con trỏ trên canvas đã lọc qua InputController (click = bấm không kéo), phát cho các
 * tính năng (chọn đối tượng, menu chuột phải) mà không để chúng phụ thuộc vào camera.
 * Toạ độ: CSS px trong cửa sổ (clientX/Y).
 */
export interface PointerHandlers {
  /** button: 0 trái, 1 giữa, 2 phải. */
  onClick?: (x: number, y: number, button: number, touch: boolean) => void
  /** null = con trỏ rời canvas hoặc đang kéo. */
  onHover?: (point: { x: number; y: number } | null) => void
  /** Chạm nhiều ngón (≥ 3) trên canvas rồi nhấc ra. */
  onMultiTap?: (fingers: number) => void
}

const handlers = new Set<PointerHandlers>()

export function registerPointerHandlers(h: PointerHandlers): () => void {
  handlers.add(h)
  return () => handlers.delete(h)
}

export function emitPointerClick(x: number, y: number, button: number, touch = false) {
  for (const h of handlers) h.onClick?.(x, y, button, touch)
}

export function emitPointerHover(point: { x: number; y: number } | null) {
  for (const h of handlers) h.onHover?.(point)
}

export function emitPointerMultiTap(fingers: number) {
  for (const h of handlers) h.onMultiTap?.(fingers)
}
