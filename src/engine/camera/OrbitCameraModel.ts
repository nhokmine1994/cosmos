import { Quaternion, Vector3, type Camera } from 'three'
import { CAMERA_CONFIG, DAMPING } from './cameraConfig'
import { damp, dampFactor } from './damping'
import type { ViewInfo } from './FreeCameraModel'
import type { FrameInput } from './InputController'

export const TOP_PHI = 0.02
export const SIDE_PHI = Math.PI / 2

/**
 * Ngưỡng |sin φ|: dưới LOW (sát cực) kéo ngang xoay quanh trục đứng của màn hình như trackball,
 * trên HIGH xoay quanh trục Y của cảnh (chân trời giữ thẳng), ở giữa pha trộn.
 */
const POLE_LOW = 0.15
const POLE_HIGH = 0.5
/** Mỗi radian kéo ở xa cực làm thẳng lại chân trời với hệ số này (1 rad → còn ~22%). */
const LEVEL_PER_RAD = 1.5
/** Chia nhỏ bước xoay để quỹ đạo kéo không phụ thuộc FPS. */
const MAX_STEP = 0.05

/** Hệ số zoom theo pixel con lăn: radius *= exp(wheel · k). */
const WHEEL_ZOOM = 0.0012
/** Tốc độ phím trong Orbit: xoay (rad/s), zoom (log-radius/s). */
const KEY_ROTATE = 1.1
const KEY_ZOOM = 1.3

const AXIS_X = new Vector3(1, 0, 0)
const AXIS_Y = new Vector3(0, 1, 0)
const AXIS_Z = new Vector3(0, 0, 1)

const _offset = new Vector3()
const _right = new Vector3()
const _up = new Vector3()
const _axis = new Vector3()
const _q = new Quaternion()
const _goal = new Quaternion()

const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Tư thế chân trời thẳng: đứng ở góc phương vị θ, góc φ từ trục +Y, nhìn về tâm. */
function levelPose(theta: number, phi: number, out: Quaternion): Quaternion {
  out.setFromAxisAngle(AXIS_Y, theta)
  return out.multiply(_q.setFromAxisAngle(AXIS_X, phi - Math.PI / 2))
}

export interface OrbitLimits {
  minRadius: number
  /** Giới hạn khoảng cách camera tới gốc toạ độ (tâm thiên hà). */
  maxDistance: number
  /** Điểm nhìn (sau khi pan) không được rời tâm quá bán kính này. */
  maxTargetDistance: number
}

/**
 * Camera quay quanh một điểm (mặc định tâm thiên hà): kéo trái xoay, con lăn zoom theo hàm mũ,
 * kéo phải pan điểm nhìn. A/D xoay, W/S zoom, Q/E nghiêng, R đưa điểm nhìn về tâm.
 *
 * Hướng là một quaternion, không có giới hạn góc: kéo dọc đi vòng trọn 360° qua cả hai cực. Qua cực
 * thì cảnh lộn ngược một cách liên tục (không lật, không khoá gimbal), kéo ngang vẫn đi đúng chiều
 * tay. Góc kéo được "tiêu" dần bằng damping → có quán tính.
 */
export class OrbitCameraModel {
  readonly target = new Vector3()
  readonly targetGoal = new Vector3()
  radius = 1
  radiusGoal = 1
  /** Hướng camera; camera đứng ở phía +Z của nó, cách điểm nhìn `radius`. */
  readonly orientation = levelPose(0, Math.PI / 3, new Quaternion())
  /** Góc còn phải xoay (rad): ngang dương = sang phải, dọc dương = xuống dưới. */
  private pendingYaw = 0
  private pendingPitch = 0
  /** Khoá góc nghiêng dọc (Top / Side view); null = xoay dọc tự do. */
  phiLock: number | null = null
  /** Khoá pan và phím R (chế độ Follow — luôn bám tâm đối tượng). */
  panLocked = false
  /** 0 → 1: pha trộn từ hướng nhìn cũ sang hướng nhìn quỹ đạo sau khi chuyển chế độ. */
  private refocus = 1
  private readonly refocusFrom = new Quaternion()
  private readonly limits: OrbitLimits

  constructor(limits: OrbitLimits) {
    this.limits = limits
  }

  /** Góc của vị trí camera từ trục +Y (0 = ngay trên, π = ngay dưới). */
  get phi(): number {
    _offset.copy(AXIS_Z).applyQuaternion(this.orientation)
    return Math.atan2(Math.hypot(_offset.x, _offset.z), _offset.y)
  }

  /** Góc phương vị của vị trí camera quanh trục Y. */
  get theta(): number {
    _offset.copy(AXIS_Z).applyQuaternion(this.orientation)
    return Math.atan2(_offset.x, _offset.z)
  }

  /**
   * Nhận camera hiện tại mà không giật: vị trí camera giữ nguyên, còn hướng nhìn quay mượt từ hướng
   * cũ về phía tâm (slerp, xem `applyTo`). `keepRoll`: giữ độ nghiêng của chân trời (đang lộn ngược
   * thì vẫn lộn ngược), dùng khi chỉ đổi thang đo; mặc định về chân trời thẳng.
   */
  syncFrom(camera: Camera, center: Vector3, keepRoll = false) {
    this.target.copy(center)
    this.targetGoal.copy(center)
    _offset.subVectors(camera.position, center)
    const distance = _offset.length()
    this.radius = this.radiusGoal = this.clampRadius(Math.max(distance, this.limits.minRadius))
    if (distance > 0) _offset.divideScalar(distance)
    else _offset.copy(AXIS_Z)
    const aligned = _axis.copy(AXIS_Z).applyQuaternion(camera.quaternion).dot(_offset) > 1 - 1e-9
    if (keepRoll && aligned) this.orientation.copy(camera.quaternion)
    else {
      const phi = Math.atan2(Math.hypot(_offset.x, _offset.z), _offset.y)
      levelPose(Math.atan2(_offset.x, _offset.z), phi, this.orientation)
      if (keepRoll) {
        _right.copy(AXIS_X).applyQuaternion(camera.quaternion)
        _up.copy(AXIS_Y).applyQuaternion(camera.quaternion)
        this.orientation.multiply(_q.setFromAxisAngle(AXIS_Z, Math.atan2(_right.y, _up.y)))
      }
    }
    this.pendingYaw = this.pendingPitch = 0
    this.refocusFrom.copy(camera.quaternion)
    this.refocus = 0
  }

  update(input: FrameInput, dt: number, view: ViewInfo) {
    const k = input.keys
    const cfg = CAMERA_CONFIG

    this.pendingYaw -= input.rotateX * cfg.rotateSpeed
    this.pendingPitch -= input.rotateY * cfg.rotateSpeed
    if (k.has('KeyA')) this.pendingYaw -= KEY_ROTATE * dt
    if (k.has('KeyD')) this.pendingYaw += KEY_ROTATE * dt
    if (k.has('KeyE')) this.pendingPitch -= KEY_ROTATE * dt
    if (k.has('KeyQ')) this.pendingPitch += KEY_ROTATE * dt
    if (this.phiLock !== null) this.pendingPitch = 0

    let zoom = input.wheel * WHEEL_ZOOM
    if (k.has('KeyW')) zoom -= KEY_ZOOM * dt
    if (k.has('KeyS')) zoom += KEY_ZOOM * dt
    if (zoom !== 0) this.radiusGoal = this.clampRadius(this.radiusGoal * Math.exp(zoom))

    if (!this.panLocked && input.pressed.has('KeyR')) this.targetGoal.set(0, 0, 0)

    if (!this.panLocked && (input.panX !== 0 || input.panY !== 0)) {
      // Pan "nắm kéo": px → đv tại khoảng cách tới điểm nhìn.
      const unitsPerPx = (2 * Math.tan(view.fovRad / 2) * this.radius) / view.heightPx
      this.basis()
      this.targetGoal.addScaledVector(_right, -input.panX * unitsPerPx)
      this.targetGoal.addScaledVector(_up, input.panY * unitsPerPx)
      this.targetGoal.clampLength(0, this.limits.maxTargetDistance)
      this.radiusGoal = this.clampRadius(this.radiusGoal)
    }

    const rs = view.responsiveness
    const turn = dampFactor(DAMPING.orbitAngle * rs, dt)
    const yaw = this.pendingYaw * turn
    const pitch = this.pendingPitch * turn
    this.pendingYaw -= yaw
    this.pendingPitch -= pitch
    if (this.phiLock === null) this.rotate(yaw, pitch)
    else this.rotateLocked(yaw, this.phiLock, turn)
    // Zoom làm mượt trong không gian log → tốc độ cảm nhận đều ở mọi khoảng cách.
    this.radius = Math.exp(
      damp(Math.log(this.radius), Math.log(this.radiusGoal), DAMPING.orbitRadius * rs, dt),
    )
    this.target.lerp(this.targetGoal, dampFactor(DAMPING.orbitTarget * rs, dt))
    if (this.refocus < 1) {
      this.refocus = damp(this.refocus, 1, DAMPING.refocus * rs, dt)
      if (this.refocus > 0.999) this.refocus = 1
    }
  }

  applyTo(camera: Camera) {
    camera.position
      .copy(AXIS_Z)
      .applyQuaternion(this.orientation)
      .multiplyScalar(this.radius)
      .add(this.target)
    camera.quaternion.copy(this.orientation)
    if (this.refocus < 1) {
      // smoothstep cho đầu/cuối êm.
      const t = this.refocus * this.refocus * (3 - 2 * this.refocus)
      _q.copy(this.refocusFrom).slerp(camera.quaternion, t)
      camera.quaternion.copy(_q)
    }
  }

  /** Dời điểm nhìn theo vật đang bám (vd. hành tinh đang chuyển động), giữ nguyên góc và bán kính. */
  translate(delta: Vector3) {
    this.target.add(delta)
    this.targetGoal.add(delta)
  }

  /** Nhân bán kính hiện tại và đích (vd. thiên thể đổi kích thước hiển thị) — không qua giới hạn. */
  scaleRadius(k: number) {
    this.radius *= k
    this.radiusGoal *= k
  }

  /** Đặt bán kính đích (vd. giữ quán tính zoom khi đổi thang đo). */
  setRadiusGoal(r: number) {
    this.radiusGoal = this.clampRadius(r)
  }

  /** Khoá góc nghiêng dọc (Top / Side view) hoặc mở khoá (null). */
  setPhiLock(phi: number | null) {
    this.phiLock = phi
  }

  /** Xoay tức thì góc phương vị theo chuyển động quỹ đạo (Follow mode), giữ nguyên góc tương đối. */
  rotateAzimuth(deltaTheta: number) {
    this.orientation.premultiply(_q.setFromAxisAngle(AXIS_Y, deltaTheta))
  }

  /** Trôi nhẹ góc phương vị (Cinematic mode). */
  driftAzimuth(deltaTheta: number) {
    this.pendingYaw += deltaTheta
  }

  /** Bán kính hợp lệ: không quá gần, và camera không vượt maxDistance tính từ tâm. */
  private clampRadius(r: number): number {
    const max = Math.max(this.limits.minRadius, this.limits.maxDistance - this.targetGoal.length())
    return Math.max(this.limits.minRadius, Math.min(max, r))
  }

  private basis() {
    _right.copy(AXIS_X).applyQuaternion(this.orientation)
    _up.copy(AXIS_Y).applyQuaternion(this.orientation)
  }

  /** Xoay tự do: ngang quanh trục Y (sát cực: quanh trục đứng màn hình), dọc quanh trục ngang màn hình. */
  private rotate(yaw: number, pitch: number) {
    const q = this.orientation
    const steps = Math.ceil(Math.max(Math.abs(yaw), Math.abs(pitch)) / MAX_STEP)
    for (let i = 0; i < steps; i++) {
      this.basis()
      // Đang lộn ngược thì trục Y đổi dấu, để kéo ngang vẫn cùng chiều với tay.
      const side = _up.y < 0 ? -1 : 1
      const upright = smoothstep(POLE_LOW, POLE_HIGH, Math.abs(_up.y))
      _axis
        .set(0, side, 0)
        .lerp(_up, 1 - upright)
        .normalize()
      q.premultiply(_q.setFromAxisAngle(_axis, yaw / steps))
      q.multiply(_q.setFromAxisAngle(AXIS_X, pitch / steps))
      // Đi ngang qua gần cực để lại chân trời nghiêng: thẳng dần theo quãng kéo, về phía gần nhất
      // (đứng hoặc lộn ngược), không bao giờ tự xoay khi người dùng không kéo.
      this.basis()
      const roll = Math.atan2(_right.y, Math.abs(_up.y)) * (_up.y < 0 ? -1 : 1)
      const away = smoothstep(POLE_LOW, POLE_HIGH, Math.hypot(_right.y, _up.y))
      const amount = (away * LEVEL_PER_RAD * (Math.abs(yaw) + Math.abs(pitch))) / steps
      q.multiply(_q.setFromAxisAngle(AXIS_Z, -roll * (1 - Math.exp(-amount))))
      q.normalize()
    }
  }

  /** Top / Side: góc dọc tiến về `phi`, chân trời thẳng, chỉ còn xoay ngang quanh trục Y. */
  private rotateLocked(yaw: number, phi: number, turn: number) {
    const q = this.orientation
    q.premultiply(_q.setFromAxisAngle(AXIS_Y, yaw))
    // Góc phương vị của tư thế khoá gần hướng hiện tại nhất (phần xoắn quanh Y) → đường quay ngắn nhất.
    _goal.copy(q).multiply(_q.setFromAxisAngle(AXIS_X, Math.PI / 2 - phi))
    levelPose(2 * Math.atan2(_goal.y, _goal.w), phi, _goal)
    q.slerp(_goal, turn).normalize()
  }
}
