/**
 * Sự kiện con trỏ trên canvas đã lọc qua InputController (click = bấm không kéo), phát cho các
 * tính năng (chọn đối tượng, menu chuột phải) mà không để chúng phụ thuộc vào camera.
 * Toạ độ: CSS px trong cửa sổ (clientX/Y).
 */
export interface PointerHandlers {
  /** button: 0 trái, 1 giữa, 2 phải. */
  onClick?: (x: number, y: number, button: number) => void
  /** null = con trỏ rời canvas hoặc đang kéo. */
  onHover?: (point: { x: number; y: number } | null) => void
}

const handlers = new Set<PointerHandlers>()

export function registerPointerHandlers(h: PointerHandlers): () => void {
  handlers.add(h)
  return () => handlers.delete(h)
}

export function emitPointerClick(x: number, y: number, button: number) {
  for (const h of handlers) h.onClick?.(x, y, button)
}

export function emitPointerHover(point: { x: number; y: number } | null) {
  for (const h of handlers) h.onHover?.(point)
}
