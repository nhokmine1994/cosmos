import { Quaternion, Spherical, Vector3, type Camera } from 'three'
import { CAMERA_CONFIG, DAMPING } from './cameraConfig'
import { damp, dampFactor } from './damping'
import type { ViewInfo } from './FreeCameraModel'
import type { FrameInput } from './InputController'

export const TOP_PHI = 0.02
export const SIDE_PHI = Math.PI / 2

const MIN_PHI = TOP_PHI
const MAX_PHI = Math.PI - 0.02
const clampPhi = (p: number) => Math.max(MIN_PHI, Math.min(MAX_PHI, p))

/** Hệ số zoom theo pixel con lăn: radius *= exp(wheel · k). */
const WHEEL_ZOOM = 0.0012
/** Tốc độ phím trong Orbit: xoay (rad/s), zoom (log-radius/s). */
const KEY_ROTATE = 1.1
const KEY_ZOOM = 1.3

const _offset = new Vector3()
const _forward = new Vector3()
const _right = new Vector3()
const _up = new Vector3()
const _spherical = new Spherical()
const _q = new Quaternion()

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
 * Mọi đại lượng có "giá trị đích" và giá trị hiện tại đuổi theo bằng damping → có quán tính.
 */
export class OrbitCameraModel {
  readonly target = new Vector3()
  readonly targetGoal = new Vector3()
  radius = 1
  radiusGoal = 1
  theta = 0
  thetaGoal = 0
  phi = Math.PI / 3
  phiGoal = Math.PI / 3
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

  /**
   * Nhận camera hiện tại mà không giật: vị trí camera giữ nguyên (toạ độ cầu tính quanh `center`),
   * còn hướng nhìn quay mượt từ hướng cũ về phía tâm (slerp, xem `applyTo`).
   */
  syncFrom(camera: Camera, center: Vector3) {
    this.target.copy(center)
    this.targetGoal.copy(center)
    _spherical.setFromVector3(_offset.subVectors(camera.position, center))
    this.radius = this.radiusGoal = this.clampRadius(
      Math.max(_spherical.radius, this.limits.minRadius),
    )
    this.theta = this.thetaGoal = _spherical.theta
    this.phi = this.phiGoal = clampPhi(_spherical.phi)
    this.refocusFrom.copy(camera.quaternion)
    this.refocus = 0
  }

  update(input: FrameInput, dt: number, view: ViewInfo) {
    const k = input.keys
    const cfg = CAMERA_CONFIG

    this.thetaGoal -= input.rotateX * cfg.rotateSpeed
    if (this.phiLock === null) {
      this.phiGoal = clampPhi(this.phiGoal - input.rotateY * cfg.rotateSpeed)
    } else {
      this.phiGoal = this.phiLock
    }

    if (k.has('KeyA')) this.thetaGoal -= KEY_ROTATE * dt
    if (k.has('KeyD')) this.thetaGoal += KEY_ROTATE * dt
    if (this.phiLock === null) {
      if (k.has('KeyE')) this.phiGoal = clampPhi(this.phiGoal - KEY_ROTATE * dt)
      if (k.has('KeyQ')) this.phiGoal = clampPhi(this.phiGoal + KEY_ROTATE * dt)
    }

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
    this.theta = damp(this.theta, this.thetaGoal, DAMPING.orbitAngle * rs, dt)
    this.phi = damp(this.phi, this.phiGoal, DAMPING.orbitAngle * rs, dt)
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
    _spherical.set(this.radius, this.phi, this.theta)
    camera.position.setFromSpherical(_spherical).add(this.target)
    camera.up.set(0, 1, 0)
    camera.lookAt(this.target)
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
    this.phiLock = phi === null ? null : clampPhi(phi)
    if (this.phiLock !== null) this.phiGoal = this.phiLock
  }

  /** Xoay tức thì góc phương vị theo chuyển động quỹ đạo (Follow mode), giữ nguyên góc tương đối. */
  rotateAzimuth(deltaTheta: number) {
    this.theta += deltaTheta
    this.thetaGoal += deltaTheta
  }

  /** Trôi nhẹ góc phương vị (Cinematic mode). */
  driftAzimuth(deltaTheta: number) {
    this.thetaGoal += deltaTheta
  }

  /** Bán kính hợp lệ: không quá gần, và camera không vượt maxDistance tính từ tâm. */
  private clampRadius(r: number): number {
    const max = Math.max(this.limits.minRadius, this.limits.maxDistance - this.targetGoal.length())
    return Math.max(this.limits.minRadius, Math.min(max, r))
  }

  private basis() {
    _spherical.set(1, this.phi, this.theta)
    _forward.setFromSpherical(_spherical).negate()
    _right.crossVectors(_forward, _up.set(0, 1, 0)).normalize()
    _up.crossVectors(_right, _forward).normalize()
  }
}
