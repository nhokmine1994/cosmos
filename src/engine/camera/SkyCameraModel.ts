import { Quaternion, Vector3 } from 'three'
import { dampFactor } from './damping'
import type { ViewInfo } from './FreeCameraModel'
import type { FrameInput } from './InputController'

/** Hướng nhìn từ mặt đất (độ): phương vị 0 = Bắc, 90 = Đông; độ cao trên chân trời. */
export interface SkyLook {
  az: number
  alt: number
}

export const SKY_MIN_ALT = -35
export const SKY_MAX_ALT = 90
const MIN_FOV_DEG = 2
const MAX_FOV_DEG = 80
/** Tốc độ quay / phóng bằng phím. */
const KEY_TURN_PER_S = 1.1
const KEY_ZOOM_PER_S = 1.2
const ZOOM_PER_WHEEL = 0.0012
/** Gần thiên đỉnh, kéo ngang phải quay nhiều hơn để trời đi theo tay; chặn để không quay tít. */
const MAX_AZIMUTH_GAIN = 4
const SMOOTHING = 14
const RAD = Math.PI / 180

const _q = new Quaternion()
const _X = new Vector3(1, 0, 0)
const _Y = new Vector3(0, 1, 0)

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/**
 * Camera đứng yên trên mặt đất, chỉ quay đầu và phóng to. Hệ tại chỗ: x = Đông, y = lên, z = Nam.
 * Giữ góc phương vị / độ cao riêng nên nhìn thẳng thiên đỉnh không bị khựng và chân trời luôn thẳng.
 */
export class SkyCameraModel {
  readonly quaternion = new Quaternion()
  private readonly now = { az: 0, alt: 0, fov: 60 }
  private readonly goal = { az: 0, alt: 0, fov: 60 }
  private home: SkyLook = { az: 0, alt: 0 }
  private baseFov = 60

  start(look: SkyLook, baseFov: number) {
    this.home = { ...look }
    this.baseFov = baseFov
    Object.assign(this.goal, look, { fov: baseFov })
    Object.assign(this.now, this.goal)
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

  /** Quay tới một hướng (mượt, theo đường ngắn hơn). */
  lookAt(look: SkyLook) {
    const delta = ((((look.az - this.goal.az) % 360) + 540) % 360) - 180
    this.goal.az += delta
    this.goal.alt = clamp(look.alt, SKY_MIN_ALT, SKY_MAX_ALT)
  }

  get look(): SkyLook {
    return { az: ((this.now.az % 360) + 360) % 360, alt: this.now.alt }
  }

  get fov(): number {
    return this.now.fov
  }

  update(input: FrameInput, dt: number, view: ViewInfo) {
    const { now, goal } = this
    // Độ trên mỗi pixel ở giữa màn hình → điểm đang kéo đi theo con trỏ ở mọi mức phóng.
    const perPx = (2 * Math.tan((now.fov * RAD) / 2)) / Math.max(1, view.heightPx) / RAD
    const keys = input.keys
    const axis = (plus: string[], minus: string[]) =>
      (plus.some((k) => keys.has(k)) ? 1 : 0) - (minus.some((k) => keys.has(k)) ? 1 : 0)
    const turn = KEY_TURN_PER_S * now.fov * dt
    const gain = Math.min(MAX_AZIMUTH_GAIN, 1 / Math.max(1e-3, Math.cos(now.alt * RAD)))

    goal.az -= (input.rotateX + input.panX) * perPx * gain
    goal.az += axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']) * turn
    goal.alt += (input.rotateY + input.panY) * perPx
    goal.alt += axis(['KeyE', 'ArrowUp'], ['KeyQ', 'ArrowDown']) * turn
    goal.alt = clamp(goal.alt, SKY_MIN_ALT, SKY_MAX_ALT)
    const zoom = input.wheel * ZOOM_PER_WHEEL - axis(['KeyW'], ['KeyS']) * KEY_ZOOM_PER_S * dt
    goal.fov = this.clampFov(goal.fov * Math.exp(zoom))
    if (input.pressed.has('KeyR')) {
      this.lookAt(this.home)
      goal.fov = this.baseFov
    }

    const k = dampFactor(SMOOTHING * view.responsiveness, dt)
    now.az += (goal.az - now.az) * k
    now.alt += (goal.alt - now.alt) * k
    now.fov *= Math.pow(goal.fov / now.fov, k)
    this.writeQuaternion()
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
