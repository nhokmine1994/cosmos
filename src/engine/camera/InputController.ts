/** Trạng thái nhập liệu gom lại trong một frame (được reset sau mỗi lần `consume`). */
export interface FrameInput {
  /** Phím đang giữ (KeyboardEvent.code). */
  keys: ReadonlySet<string>
  /** Phím vừa nhấn trong frame này (để bắt phím chuyển chế độ…). */
  pressed: ReadonlySet<string>
  /** Δ pixel khi kéo chuột trái (xoay). */
  rotateX: number
  rotateY: number
  /** Δ pixel khi kéo chuột phải/giữa (pan). */
  panX: number
  panY: number
  /** Tổng deltaY con lăn đã quy về pixel (dương = cuộn xuống = lùi ra). */
  wheel: number
}

/** Ngưỡng kéo (px): dưới mức này một lần bấm vẫn được coi là click, không xoay/pan. */
export const DRAG_THRESHOLD_PX = 5

const WHEEL_LINE_PX = 16
const WHEEL_PAGE_PX = 800
/** Chặn một sự kiện con lăn quá lớn (touchpad / chuột free-spin) gây nhảy camera. */
const WHEEL_EVENT_CLAMP = 300

interface PointerDrag {
  id: number
  button: number
  startX: number
  startY: number
  lastX: number
  lastY: number
  dragging: boolean
}

/**
 * Lắng nghe DOM (bàn phím trên window, chuột trên canvas) và gom thành delta mỗi frame.
 * Không phụ thuộc React hay three.js để dễ kiểm thử và tái sử dụng.
 */
export class InputController {
  private readonly keys = new Set<string>()
  private pressed = new Set<string>()
  private rotateX = 0
  private rotateY = 0
  private panX = 0
  private panY = 0
  private wheel = 0
  private drag: PointerDrag | null = null
  private element: HTMLElement | null = null
  /** Gọi khi một lần bấm không vượt ngưỡng kéo (dành cho chọn đối tượng sau này). */
  onClick: ((x: number, y: number, button: number) => void) | null = null
  /** Con trỏ di chuyển trên canvas khi không bấm (null = rời canvas / bắt đầu kéo). */
  onHover: ((point: { x: number; y: number } | null) => void) | null = null

  attach(element: HTMLElement) {
    this.element = element
    window.addEventListener('keydown', this.handleKeyDown)
    window.addEventListener('keyup', this.handleKeyUp)
    window.addEventListener('blur', this.handleBlur)
    element.addEventListener('pointerdown', this.handlePointerDown)
    element.addEventListener('pointermove', this.handlePointerMove)
    element.addEventListener('pointerup', this.handlePointerUp)
    element.addEventListener('pointercancel', this.handlePointerUp)
    element.addEventListener('pointerleave', this.handlePointerLeave)
    element.addEventListener('wheel', this.handleWheel, { passive: false })
    element.addEventListener('contextmenu', this.preventContextMenu)
  }

  detach() {
    const el = this.element
    window.removeEventListener('keydown', this.handleKeyDown)
    window.removeEventListener('keyup', this.handleKeyUp)
    window.removeEventListener('blur', this.handleBlur)
    if (el) {
      el.removeEventListener('pointerdown', this.handlePointerDown)
      el.removeEventListener('pointermove', this.handlePointerMove)
      el.removeEventListener('pointerup', this.handlePointerUp)
      el.removeEventListener('pointercancel', this.handlePointerUp)
      el.removeEventListener('pointerleave', this.handlePointerLeave)
      el.removeEventListener('wheel', this.handleWheel)
      el.removeEventListener('contextmenu', this.preventContextMenu)
    }
    this.element = null
    this.handleBlur()
  }

  /** Lấy input của frame hiện tại và reset các delta. */
  consume(): FrameInput {
    const out: FrameInput = {
      keys: this.keys,
      pressed: this.pressed,
      rotateX: this.rotateX,
      rotateY: this.rotateY,
      panX: this.panX,
      panY: this.panY,
      wheel: this.wheel,
    }
    this.pressed = new Set()
    this.rotateX = this.rotateY = this.panX = this.panY = this.wheel = 0
    return out
  }

  private static isTyping(e: KeyboardEvent): boolean {
    const t = e.target as HTMLElement | null
    return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (InputController.isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return
    if (!e.repeat) this.pressed.add(e.code)
    this.keys.add(e.code)
  }

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code)
  }

  /** Mất focus: thả hết phím để camera không tự bay mãi. */
  private handleBlur = () => {
    this.keys.clear()
    this.drag = null
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.drag) return
    this.drag = {
      id: e.pointerId,
      button: e.button,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      dragging: false,
    }
    try {
      this.element?.setPointerCapture(e.pointerId)
    } catch {
      // Con trỏ không còn hoạt động (vd. sự kiện tổng hợp): vẫn xử lý kéo bình thường.
    }
  }

  private handlePointerMove = (e: PointerEvent) => {
    const d = this.drag
    if (!d) {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen')
        this.onHover?.({ x: e.clientX, y: e.clientY })
      return
    }
    if (d.id !== e.pointerId) return
    if (!d.dragging) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < DRAG_THRESHOLD_PX) return
      // Vượt ngưỡng: bắt đầu kéo từ vị trí hiện tại (không cộng dồn 5 px đầu → không giật).
      d.dragging = true
      this.onHover?.(null)
      d.lastX = e.clientX
      d.lastY = e.clientY
      return
    }
    const dx = e.clientX - d.lastX
    const dy = e.clientY - d.lastY
    d.lastX = e.clientX
    d.lastY = e.clientY
    if (d.button === 0 && !e.shiftKey) {
      this.rotateX += dx
      this.rotateY += dy
    } else {
      // Chuột phải, chuột giữa, hoặc Shift + chuột trái (touchpad) → pan.
      this.panX += dx
      this.panY += dy
    }
  }

  private handlePointerUp = (e: PointerEvent) => {
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    if (this.element?.hasPointerCapture(e.pointerId))
      this.element.releasePointerCapture(e.pointerId)
    if (!d.dragging && e.type === 'pointerup') this.onClick?.(e.clientX, e.clientY, d.button)
    this.drag = null
  }

  private handlePointerLeave = () => {
    if (!this.drag) this.onHover?.(null)
  }

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault()
    const unit = e.deltaMode === 1 ? WHEEL_LINE_PX : e.deltaMode === 2 ? WHEEL_PAGE_PX : 1
    const dy = e.deltaY * unit
    this.wheel += Math.max(-WHEEL_EVENT_CLAMP, Math.min(WHEEL_EVENT_CLAMP, dy))
  }

  private preventContextMenu = (e: Event) => e.preventDefault()
}
