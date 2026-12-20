import { Quaternion, Vector3 } from 'three'
import { dampFactor } from './damping'
import type { ViewInfo } from './FreeCameraModel'
import type { FrameInput } from './InputController'
import { isTurning, KEY_TURN, TURN_PER_PX } from './SurfaceCameraModel'

/** Hướng nhìn từ mặt đất (độ): phương vị 0 = Bắc, 90 = Đông; độ cao trên chân trời. */
export interface SkyLook {
  az: number
  alt: number
}

export const SKY_MAX_ALT = 90
/** Phím R: ngẩng vừa phải, vẫn thấy chân trời. */
const HOME_ALT = 20
const MIN_FOV_DEG = 2
const MAX_FOV_DEG = 80
const KEY_ZOOM_PER_S = 1.2
const ZOOM_PER_WHEEL = 0.0012
/** Gần thiên đỉnh, kéo ngang phải quay nhiều hơn để trời đi theo tay; chặn để không quay tít. */
const MAX_AZIMUTH_GAIN = 4
const SMOOTHING = 14
/** Tự quay tới một hướng (ESC, R): chậm hơn để theo kịp bằng mắt. */
const GLIDE_SMOOTHING = 4.5
const RAD = Math.PI / 180

const _q = new Quaternion()
const _X = new Vector3(1, 0, 0)
const _Y = new Vector3(0, 1, 0)

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** Độ mỗi pixel ở giữa màn hình: kéo bao nhiêu, bầu trời đi theo con trỏ bấy nhiêu. */
export function skyDegPerPx(fovDeg: number, heightPx: number): number {
  return (2 * Math.tan((fovDeg * RAD) / 2)) / Math.max(1, heightPx) / RAD
}

/**
 * Phần ngửa lên khỏi đường chân trời của camera mặt đất: đứng yên, chỉ quay đầu và phóng to. Hệ tại
 * chỗ: x = Đông, y = lên, z = Nam. Nghiêng / xoay (kéo phải, hai ngón, phím) cùng chiều và cùng tốc
 * độ với camera mặt đất để một cử chỉ đi qua chân trời không đổi chiều.
 */
export class SkyCameraModel {
  readonly quaternion = new Quaternion()
  readonly now = { az: 0, alt: 0, fov: 60 }
  readonly goal = { az: 0, alt: 0, fov: 60 }
  private baseFov = 60
  private gliding = false

  /** Nhận hướng nhìn và quán tính đang có. */
  start(now: SkyLook, goal: SkyLook, fov: number, baseFov: number) {
    this.baseFov = baseFov
    Object.assign(this.now, now, { fov })
    Object.assign(this.goal, goal, { fov: baseFov })
    this.gliding = false
    this.writeQuaternion()
  }

  /** Khung hình đổi tỉ lệ (xoay điện thoại): giữ mức phóng to đang có. */
  setBaseFov(fov: number) {
    if (fov === this.baseFov) return
    const k = fov / this.baseFov
    this.baseFov = fov
    this.goal.fov = this.clampFov(this.goal.fov * k)
    this.now.fov = this.clampFov(this.now.fov * k)
  }

  /** Quay tới một hướng (mượt, theo đường ngắn hơn). Người dùng thao tác là dừng. */
  lookAt(look: SkyLook) {
    const delta = ((((look.az - this.goal.az) % 360) + 540) % 360) - 180
    this.goal.az += delta
    this.goal.alt = clamp(look.alt, -90, SKY_MAX_ALT)
    this.gliding = true
  }

  resetFov() {
    this.goal.fov = this.baseFov
  }

  get look(): SkyLook {
    return { az: ((this.now.az % 360) + 360) % 360, alt: this.now.alt }
  }

  get fov(): number {
    return this.now.fov
  }

  /** Trả về true nếu người dùng vừa đổi hướng nhìn. */
  update(input: FrameInput, dt: number, view: ViewInfo): boolean {
    const { now, goal } = this
    const perPx = skyDegPerPx(now.fov, view.heightPx)
    const keys = input.keys
    const axis = (plus: string[], minus: string[]) =>
      (plus.some((k) => keys.has(k)) ? 1 : 0) - (minus.some((k) => keys.has(k)) ? 1 : 0)
    const zoomed = Math.min(1, now.fov / this.baseFov)
    const gain = Math.min(MAX_AZIMUTH_GAIN, 1 / Math.max(1e-3, Math.cos(now.alt * RAD)))

    // Nắm kéo bầu trời.
    let az = -input.rotateX * perPx * gain
    let alt = input.rotateY * perPx
    if (isTurning(input)) {
      az += input.panX * TURN_PER_PX * zoomed
      alt -= input.panY * TURN_PER_PX * zoomed
    }
    const turn = KEY_TURN * zoomed * dt
    az += axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']) * turn
    alt += axis(['KeyQ', 'ArrowUp'], ['KeyE', 'ArrowDown']) * turn
    const touched = az !== 0 || alt !== 0
    if (touched) {
      if (this.gliding) {
        // Cầm lái giữa lúc đang tự quay: tiếp tục từ chỗ đang nhìn.
        goal.az = now.az
        goal.alt = now.alt
        this.gliding = false
      }
      goal.az += az
      goal.alt = clamp(goal.alt + alt, -90, SKY_MAX_ALT)
    }
    const zoom = input.wheel * ZOOM_PER_WHEEL - axis(['KeyW'], ['KeyS']) * KEY_ZOOM_PER_S * dt
    goal.fov = this.clampFov(goal.fov * Math.exp(zoom))
    if (input.pressed.has('KeyR')) {
      this.lookAt({ az: goal.az, alt: HOME_ALT })
      this.resetFov()
    }

    const k = dampFactor((this.gliding ? GLIDE_SMOOTHING : SMOOTHING) * view.responsiveness, dt)
    now.az += (goal.az - now.az) * k
    now.alt += (goal.alt - now.alt) * k
    now.fov *= Math.pow(goal.fov / now.fov, k)
    this.writeQuaternion()
    return touched
  }

  private clampFov(fov: number) {
    return clamp(fov, MIN_FOV_DEG, Math.max(MAX_FOV_DEG, this.baseFov))
  }

  private writeQuaternion() {
    this.quaternion
      .setFromAxisAngle(_Y, -this.now.az * RAD)
      .multiply(_q.setFromAxisAngle(_X, this.now.alt * RAD))
  }
}
