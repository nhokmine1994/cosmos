import { Euler, Quaternion, Vector3, type Camera } from 'three'
import { confineToSphere, distanceToGalaxy } from './bounds'
import { CAMERA_CONFIG, DAMPING, type GalaxyBounds } from './cameraConfig'
import { dampFactor } from './damping'
import type { FrameInput } from './InputController'

const MAX_PITCH = Math.PI / 2 - 0.01
const clampPitch = (p: number) => Math.max(-MAX_PITCH, Math.min(MAX_PITCH, p))

/** Thông tin khung nhìn cần để quy đổi pixel → đơn vị cảnh. */
export interface ViewInfo {
  fovRad: number
  /** Nhân vào mọi λ damping (1 = mặc định, >1 = ít quán tính hơn). */
  responsiveness: number
  /** Chiều cao viewport theo CSS px (cùng hệ với delta chuột). */
  heightPx: number
}

const _forward = new Vector3()
const _right = new Vector3()
const _up = new Vector3(0, 1, 0)
const _camUp = new Vector3()
const _wish = new Vector3()
const _step = new Vector3()
const _projected = new Vector3()
const _euler = new Euler(0, 0, 0, 'YXZ')

/**
 * Camera bay tự do kiểu "fly": WASD tiến/lùi/ngang theo hướng nhìn, Q/E xuống/lên theo trục Y,
 * Shift tăng tốc, con lăn tiến/lùi theo hướng nhìn. Tốc độ tỉ lệ với khoảng cách tới thiên hà.
 */
export class FreeCameraModel {
  readonly position = new Vector3()
  /** Vận tốc hiện tại (đv/s) — tiến dần về vận tốc mong muốn để có quán tính. */
  readonly velocity = new Vector3()
  /** Quãng đường còn phải đi do con lăn / pan, được "tiêu" dần mỗi frame (zoom mượt). */
  readonly pendingMove = new Vector3()
  yaw = 0
  pitch = 0
  targetYaw = 0
  targetPitch = 0

  private readonly bounds: GalaxyBounds
  /** Khoảng cách tối đa từ camera tới tâm thiên hà. */
  private readonly maxDistance: number

  constructor(bounds: GalaxyBounds, maxDistance: number) {
    this.bounds = bounds
    this.maxDistance = maxDistance
  }

  /** Lấy trạng thái từ camera hiện có (chuyển chế độ không bị giật). */
  syncFrom(camera: Camera) {
    this.position.copy(camera.position)
    _euler.setFromQuaternion(camera.quaternion, 'YXZ')
    this.yaw = this.targetYaw = _euler.y
    this.pitch = this.targetPitch = clampPitch(_euler.x)
    this.velocity.set(0, 0, 0)
    this.pendingMove.set(0, 0, 0)
  }

  /** Tốc độ tham chiếu tại vị trí hiện tại (đv/s). */
  referenceSpeed(): number {
    const d = distanceToGalaxy(this.position, this.bounds)
    return Math.max(CAMERA_CONFIG.minSpeed, d * CAMERA_CONFIG.speedPerDistance)
  }

  update(input: FrameInput, dt: number, view: ViewInfo) {
    const cfg = CAMERA_CONFIG
    const k = input.keys
    const boost = k.has('ShiftLeft') || k.has('ShiftRight') ? cfg.boostFactor : 1
    const speed = this.referenceSpeed() * boost

    // Kéo chuột trái: xoay hướng nhìn mục tiêu (hướng thật đuổi theo có quán tính).
    this.targetYaw -= input.rotateX * cfg.rotateSpeed
    this.targetPitch = clampPitch(this.targetPitch - input.rotateY * cfg.rotateSpeed)

    // Hướng nhìn hiện tại.
    this.orientation(_q)
    _forward.set(0, 0, -1).applyQuaternion(_q)
    _right.set(1, 0, 0).applyQuaternion(_q)

    // Vận tốc mong muốn từ phím; vận tốc thật tiến dần tới nó (tăng/giảm tốc mượt).
    _wish.set(0, 0, 0)
    if (k.has('KeyW')) _wish.add(_forward)
    if (k.has('KeyS')) _wish.sub(_forward)
    if (k.has('KeyD')) _wish.add(_right)
    if (k.has('KeyA')) _wish.sub(_right)
    if (k.has('KeyE')) _wish.add(_up)
    if (k.has('KeyQ')) _wish.sub(_up)
    if (_wish.lengthSq() > 0) _wish.normalize().multiplyScalar(speed)
    // Tích phân chính xác của v(t) = wish + (v0 − wish)·e^(−λt) trên [0, dt]:
    // quãng đường không phụ thuộc FPS (Euler thường lệch vài % giữa 30 và 144 FPS).
    const lambda = DAMPING.velocity * view.responsiveness
    const f = dampFactor(lambda, dt)
    _step.subVectors(this.velocity, _wish).multiplyScalar(f / lambda)
    this.position.addScaledVector(_wish, dt).add(_step)
    this.velocity.lerp(_wish, f)

    // Con lăn: mỗi nấc đi một tỉ lệ khoảng cách tới thiên hà, tính từ vị trí SẼ TỚI
    // (vị trí + quãng đường đang chờ) và xử lý lần lượt từng nấc. Nhờ vậy lăn nhanh hay FPS thấp
    // (nhiều nấc dồn vào một frame) vẫn hội tụ dần về mặt đĩa thay vì lao xuyên qua nó.
    let notches = -input.wheel / 100
    while (Math.abs(notches) > 1e-6) {
      const n = Math.max(-1, Math.min(1, notches))
      _projected.copy(this.position).add(this.pendingMove)
      const d = distanceToGalaxy(_projected, this.bounds)
      const step = Math.max(cfg.wheelMinStep, d * cfg.wheelStepFraction) * boost
      this.pendingMove.addScaledVector(_forward, n * step)
      notches -= n
    }

    // Kéo chuột phải: pan trong mặt phẳng màn hình. Quy đổi px → đv tại khoảng cách tham chiếu
    // (khoảng cách tới thiên hà) để cảm giác như đang "nắm kéo" cảnh.
    if (input.panX !== 0 || input.panY !== 0) {
      const ref = Math.max(distanceToGalaxy(this.position, this.bounds), cfg.panMinDistance)
      const unitsPerPx = (2 * Math.tan(view.fovRad / 2) * ref) / view.heightPx
      _camUp.set(0, 1, 0).applyQuaternion(_q)
      this.pendingMove.addScaledVector(_right, -input.panX * unitsPerPx)
      this.pendingMove.addScaledVector(_camUp, input.panY * unitsPerPx)
    }

    _step
      .copy(this.pendingMove)
      .multiplyScalar(dampFactor(DAMPING.pendingMove * view.responsiveness, dt))
    this.position.add(_step)
    this.pendingMove.sub(_step)

    // Không cho bay quá xa thiên hà.
    confineToSphere(this.position, this.maxDistance, this.velocity, this.pendingMove)

    // Hướng nhìn tiến dần về hướng mục tiêu.
    const r = dampFactor(DAMPING.rotation * view.responsiveness, dt)
    this.yaw += (this.targetYaw - this.yaw) * r
    this.pitch += (this.targetPitch - this.pitch) * r
  }

  orientation(out: Quaternion): Quaternion {
    _euler.set(this.pitch, this.yaw, 0, 'YXZ')
    return out.setFromEuler(_euler)
  }

  applyTo(camera: Camera) {
    camera.position.copy(this.position)
    this.orientation(camera.quaternion)
  }
}

const _q = new Quaternion()
