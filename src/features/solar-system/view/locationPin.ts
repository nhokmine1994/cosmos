/** Phần tử DOM của dấu "Vị trí của bạn": vòng lặp frame ghi vị trí thẳng vào, không qua React. */
let pin: HTMLElement | null = null

export function registerLocationPin(el: HTMLElement | null) {
  pin = el
}

/** Đặt dấu tại điểm màn hình (px); null = ẩn. */
export function placeLocationPin(point: { x: number; y: number } | null) {
  if (!pin) return
  pin.dataset.visible = String(point !== null)
  if (point)
    pin.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`
}
