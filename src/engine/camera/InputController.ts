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
  /**
   * Chỗ bắt đầu cú kéo một ngón / chuột trái đang diễn ra, theo toạ độ −1…1 của canvas (y lên). Cùng
   * một cú kéo thì cùng một object.
   */
  dragStart?: DragStart | null
}

export interface DragStart {
  readonly x: number
  readonly y: number
}

/** Ngưỡng kéo (px): dưới mức này một lần bấm vẫn được coi là click, không xoay/pan. */
export const DRAG_THRESHOLD_PX = 5
/** Ngón tay rung nhiều hơn chuột: ngưỡng chạm riêng. */
export const TOUCH_SLOP_PX = 10
/** Nhấn giữ (ms) không di chuyển = mở menu ngữ cảnh (như chuột phải). */
export const LONG_PRESS_MS = 500
/** Chạm nhiều ngón phải nhấc hết trong khoảng này mới tính là "chạm" (không phải giữ). */
const MULTI_TAP_MS = 400
/**
 * Pinch → "pixel con lăn" tương đương: Orbit zoom theo radius *= exp(wheel · 0,0012), nên
 * wheel = ln(d0/d1) / 0,0012 cho đúng tỉ lệ ngón tay (chụm 2 lần = lùi ra 2 lần).
 */
export const PINCH_WHEEL_PER_LN = 1 / 0.0012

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

interface TouchPoint {
  startX: number
  startY: number
  lastX: number
  lastY: number
}

/** Một cử chỉ cảm ứng: từ ngón đầu tiên chạm tới khi nhấc ngón cuối cùng. */
interface TouchGesture {
  maxCount: number
  moved: boolean
  longPressFired: boolean
  startTime: number
}

/**
 * Lắng nghe DOM (bàn phím trên window, chuột/cảm ứng trên canvas) và gom thành delta mỗi frame.
 * Cảm ứng: 1 ngón kéo = xoay, 2 ngón = pinch zoom + pan theo trung điểm, chạm = click,
 * nhấn giữ = click phải (menu), chạm 3 ngón = `onMultiTap`.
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
  private readonly touches = new Map<number, TouchPoint>()
  private gesture: TouchGesture | null = null
  private dragStart: DragStart | null = null
  /** Đã thả: giữ `dragStart` tới hết frame này vì phần kéo cuối chưa được đọc. */
  private dragReleased = false
  /** Khoảng cách / trung điểm 2 ngón ở sự kiện trước (null = cần lấy mốc lại). */
  private pinch: { dist: number; midX: number; midY: number } | null = null
  private longPressTimer: ReturnType<typeof setTimeout> | null = null
  private element: HTMLElement | null = null
  /** Quy đổi phím vật lý → phím "chuẩn" mà camera dùng (phím tắt tuỳ chỉnh); null = giữ nguyên. */
  mapKey: ((code: string) => string | null) | null = null
  /** Gọi khi một lần bấm không vượt ngưỡng kéo (button 2 = chuột phải hoặc nhấn giữ). */
  onClick: ((x: number, y: number, button: number, touch: boolean) => void) | null = null
  /** Con trỏ di chuyển trên canvas khi không bấm (null = rời canvas / bắt đầu kéo). */
  onHover: ((point: { x: number; y: number } | null) => void) | null = null
  /** Chạm nhiều ngón (≥ 3) rồi nhấc ra ngay. */
  onMultiTap: ((fingers: number) => void) | null = null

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
      dragStart: this.dragStart,
    }
    if (this.dragReleased) this.setDragStart(null)
    this.pressed = new Set()
    this.rotateX = this.rotateY = this.panX = this.panY = this.wheel = 0
    return out
  }

  /** Số ngón đang chạm canvas (cho kiểm thử / gỡ lỗi). */
  get touchCount(): number {
    return this.touches.size
  }

  private static isTyping(e: KeyboardEvent): boolean {
    const t = e.target as HTMLElement | null
    return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
  }

  private resolve(code: string): string | null {
    return this.mapKey ? this.mapKey(code) : code
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (InputController.isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return
    const code = this.resolve(e.code)
    if (!code) return
    if (!e.repeat) this.pressed.add(code)
    this.keys.add(code)
  }

  private handleKeyUp = (e: KeyboardEvent) => {
    const code = this.resolve(e.code)
    if (code) this.keys.delete(code)
    // Phím có thể được gán lại khi đang giữ: thả cả mã gốc.
    this.keys.delete(e.code)
  }

  /** Mất focus: thả hết phím để camera không tự bay mãi. */
  private handleBlur = () => {
    this.keys.clear()
    this.drag = null
    this.setDragStart(null)
    this.touches.clear()
    this.gesture = null
    this.pinch = null
    this.clearLongPress()
  }

  private setDragStart(point: { clientX: number; clientY: number } | null) {
    this.dragReleased = false
    const r = point && this.element?.getBoundingClientRect?.()
    this.dragStart =
      point && r && r.width > 0 && r.height > 0
        ? {
            x: ((point.clientX - r.left) / r.width) * 2 - 1,
            y: 1 - ((point.clientY - r.top) / r.height) * 2,
          }
        : null
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      this.touchDown(e)
      return
    }
    if (this.drag) return
    this.setDragStart(e.button === 0 && !e.shiftKey ? e : null)
    this.drag = {
      id: e.pointerId,
      button: e.button,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      dragging: false,
    }
    this.capture(e.pointerId)
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      this.touchMove(e)
      return
    }
    const d = this.drag
    if (!d) {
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
    if (e.pointerType === 'touch') {
      this.touchUp(e)
      return
    }
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    this.release(e.pointerId)
    this.dragReleased = true
    if (!d.dragging && e.type === 'pointerup') this.onClick?.(e.clientX, e.clientY, d.button, false)
    this.drag = null
  }

  private handlePointerLeave = (e: PointerEvent) => {
    if (e.pointerType !== 'touch' && !this.drag) this.onHover?.(null)
  }

  // ---- Cảm ứng ----

  private touchDown(e: PointerEvent) {
    this.touches.set(e.pointerId, {
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    })
    this.capture(e.pointerId)
    this.pinch = null
    if (!this.gesture) {
      this.setDragStart(e)
      this.gesture = { maxCount: 1, moved: false, longPressFired: false, startTime: e.timeStamp }
      const x = e.clientX
      const y = e.clientY
      this.longPressTimer = setTimeout(() => {
        this.longPressTimer = null
        const g = this.gesture
        if (!g || g.moved || g.maxCount !== 1 || this.touches.size !== 1) return
        g.longPressFired = true
        this.onClick?.(x, y, 2, true)
      }, LONG_PRESS_MS)
    } else {
      this.gesture.maxCount = Math.max(this.gesture.maxCount, this.touches.size)
      this.clearLongPress()
    }
  }

  private touchMove(e: PointerEvent) {
    const p = this.touches.get(e.pointerId)
    const g = this.gesture
    if (!p || !g) return
    const dx = e.clientX - p.lastX
    const dy = e.clientY - p.lastY
    p.lastX = e.clientX
    p.lastY = e.clientY
    if (!g.moved) {
      if (Math.hypot(e.clientX - p.startX, e.clientY - p.startY) < TOUCH_SLOP_PX) return
      // Bắt đầu kéo từ vị trí hiện tại (không cộng dồn phần trong ngưỡng → không giật).
      g.moved = true
      this.clearLongPress()
      this.pinch = null
      return
    }
    if (this.touches.size === 1) {
      this.rotateX += dx
      this.rotateY += dy
      return
    }
    if (this.touches.size === 2) this.updatePinch()
  }

  /** 2 ngón: tỉ lệ khoảng cách → zoom (hàm mũ), dịch trung điểm → pan. */
  private updatePinch() {
    const [a, b] = [...this.touches.values()]
    const dist = Math.max(1, Math.hypot(a.lastX - b.lastX, a.lastY - b.lastY))
    const midX = (a.lastX + b.lastX) / 2
    const midY = (a.lastY + b.lastY) / 2
    const prev = this.pinch
    this.pinch = { dist, midX, midY }
    if (!prev) return
    this.wheel += Math.log(prev.dist / dist) * PINCH_WHEEL_PER_LN
    this.panX += midX - prev.midX
    this.panY += midY - prev.midY
  }

  private touchUp(e: PointerEvent) {
    if (!this.touches.delete(e.pointerId)) return
    this.release(e.pointerId)
    // Số ngón đổi: lấy mốc pinch mới (ngón còn lại tiếp tục xoay từ vị trí của nó, không giật).
    this.pinch = null
    if (this.touches.size > 0) {
      const [rest] = this.touches.values()
      if (this.touches.size === 1) this.setDragStart({ clientX: rest.lastX, clientY: rest.lastY })
      return
    }
    this.dragReleased = true
    const g = this.gesture
    this.gesture = null
    this.clearLongPress()
    if (!g || g.moved || g.longPressFired || e.type !== 'pointerup') return
    if (g.maxCount === 1) this.onClick?.(e.clientX, e.clientY, 0, true)
    else if (g.maxCount >= 3 && e.timeStamp - g.startTime < MULTI_TAP_MS + LONG_PRESS_MS)
      this.onMultiTap?.(g.maxCount)
  }

  private clearLongPress() {
    if (this.longPressTimer !== null) clearTimeout(this.longPressTimer)
    this.longPressTimer = null
  }

  private capture(pointerId: number) {
    try {
      this.element?.setPointerCapture(pointerId)
    } catch {
      // Con trỏ không còn hoạt động (vd. sự kiện tổng hợp): vẫn xử lý kéo bình thường.
    }
  }

  private release(pointerId: number) {
    try {
      if (this.element?.hasPointerCapture(pointerId)) this.element.releasePointerCapture(pointerId)
    } catch {
      // Bỏ qua: con trỏ đã bị trình duyệt huỷ.
    }
  }

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault()
    const unit = e.deltaMode === 1 ? WHEEL_LINE_PX : e.deltaMode === 2 ? WHEEL_PAGE_PX : 1
    const dy = e.deltaY * unit
    this.wheel += Math.max(-WHEEL_EVENT_CLAMP, Math.min(WHEEL_EVENT_CLAMP, dy))
  }

  private preventContextMenu = (e: Event) => e.preventDefault()
}
