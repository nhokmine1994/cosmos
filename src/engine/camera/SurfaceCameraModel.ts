import { Matrix4, Quaternion, Vector3 } from 'three'
import { CAMERA_CONFIG, DAMPING } from './cameraConfig'
import { damp } from './damping'
import type { ViewInfo } from './FreeCameraModel'
import type { FrameInput } from './InputController'

/**
 * Góc nhìn mặt đất, gắn với thiên thể (quay theo nó). Góc theo độ, khoảng cách theo bán kính thiên
 * thể nên không phụ thuộc thang kích thước hiển thị.
 */
export interface SurfaceView {
  lat: number
  lon: number
  /** Khoảng cách camera tới điểm nhìn trên mặt đất. */
  range: number
  /** Hướng nhìn tính từ Bắc, thuận chiều kim đồng hồ. */
  heading: number
  /** 0 = nhìn thẳng xuống, 90 = nhìn ngang. */
  tilt: number
}

/** Độ cao mặt đất (bán kính thiên thể) tại vĩ độ / kinh độ (độ). */
export type GroundHeight = (latDeg: number, lonDeg: number) => number

/** Vào / rời chế độ mặt đất theo khoảng cách tới tâm (bán kính thiên thể, có trễ). */
export const SURFACE_ENTER = 2
export const SURFACE_EXIT = 2.2
/** Gần điểm nhìn nhất: ~1 km trên Trái Đất (ảnh 10 m/px, gần hơn chỉ thấy nhoè). */
export const MIN_RANGE = 1 / 6371
const MAX_RANGE = 1.6
/** Camera luôn cao hơn mặt đất ít nhất chừng này (~120 m). */
const CLEARANCE = 0.12 / 6371
const MAX_LAT = 88
export const MAX_TILT = 82

const RAD = Math.PI / 180
/** Hệ số zoom giống Orbit: cùng một nấc lăn cho cùng tỉ lệ. */
const WHEEL_ZOOM = 0.0012
const KEY_ZOOM = 1.3
export const KEY_TURN = 60
/** Độ mỗi pixel khi nghiêng / xoay (kéo phải, hai ngón). Ngửa lên trời dùng cùng tốc độ. */
export const TURN_PER_PX = 0.25

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const wrap180 = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180

/** Góc nghiêng tối đa: sát đất nhìn được chân trời, lên cao thì gập dần về nhìn thẳng xuống. */
export function maxTilt(range: number): number {
  const t = clamp(Math.log(range / 0.08) / Math.log(1 / 0.08), 0, 1)
  return MAX_TILT + (12 - MAX_TILT) * t
}

const _up = new Vector3()
const _east = new Vector3()
const _north = new Vector3()
const _ahead = new Vector3()
const _forward = new Vector3()
const _screenUp = new Vector3()
const _right = new Vector3()
const _m = new Matrix4()
const _q = new Quaternion()

/** Trục Lên / Đông / Bắc tại một điểm (hệ gắn với thiên thể: +Y = cực Bắc, +X = kinh tuyến gốc). */
function localFrame(latDeg: number, lonDeg: number) {
  const lat = latDeg * RAD
  const lon = lonDeg * RAD
  const c = Math.cos(lat)
  const s = Math.sin(lat)
  _up.set(c * Math.cos(lon), s, -c * Math.sin(lon))
  _east.set(-Math.sin(lon), 0, -Math.cos(lon))
  _north.set(-s * Math.cos(lon), c, s * Math.sin(lon))
}

/** Hệ tại chỗ (x = Đông, y = lên, z = Nam) → hệ gắn với thiên thể. */
export function groundAxes(latDeg: number, lonDeg: number, out: Quaternion): Quaternion {
  localFrame(latDeg, lonDeg)
  return out.setFromRotationMatrix(_m.makeBasis(_east, _up, _ahead.copy(_north).negate()))
}

/** Chụm hai ngón luôn kèm chút trôi trung điểm: chỉ nghiêng khi dịch cùng chiều rõ hơn chụm. */
export function isTurning(input: FrameInput): boolean {
  const pan = Math.hypot(input.panX, input.panY)
  return pan > 0 && Math.abs(input.wheel) < pan * 1.5
}

interface GroundFlight {
  from: SurfaceView
  to: SurfaceView
  /** Độ vồng (log khoảng cách) ở giữa đường. */
  hop: number
  seconds: number
  elapsed: number
}

/**
 * Camera kiểu bản đồ 3D: kéo mặt đất, zoom vào điểm nhìn, nghiêng và xoay quanh điểm nhìn. Nhận và
 * trả tư thế từ camera Orbit không giật; mọi đại lượng có quán tính như Orbit.
 */
export class SurfaceCameraModel {
  readonly goal: SurfaceView = { lat: 0, lon: 0, range: 1, heading: 0, tilt: 0 }
  readonly now: SurfaceView = { lat: 0, lon: 0, range: 1, heading: 0, tilt: 0 }
  /** Vị trí (bán kính thiên thể) và hướng nhìn trong hệ gắn với thiên thể. */
  readonly position = new Vector3()
  readonly quaternion = new Quaternion()
  /** Độ cao điểm nhìn trên mặt cầu chuẩn, đuổi theo địa hình khi DEM tải về. */
  private targetHeight = 0
  /** Nâng thêm để không chui xuống đất. */
  private lift = 0
  private blend = 1
  private readonly blendFrom = new Quaternion()
  private flight: GroundFlight | null = null
  private readonly heightAt: GroundHeight

  constructor(heightAt: GroundHeight) {
    this.heightAt = heightAt
  }

  get flying(): boolean {
    return this.flight !== null
  }

  /**
   * Nhận tư thế camera hiện tại (hệ gắn với thiên thể, bán kính = 1), vị trí giữ nguyên tuyệt đối.
   * Hướng nhìn trượt khỏi thiên thể (đã pan ra ngoài) thì quay mượt về điểm ngay dưới camera.
   */
  syncFrom(position: Vector3, quaternion: Quaternion) {
    this.flight = null
    this.targetHeight = 0
    this.lift = 0
    _forward.set(0, 0, -1).applyQuaternion(quaternion)
    _screenUp.set(0, 1, 0).applyQuaternion(quaternion)
    const b = position.dot(_forward)
    const disc = b * b - (position.lengthSq() - 1)
    const hit = b < 0 && disc > 0 ? -b - Math.sqrt(disc) : -1
    const ground = position.clone()
    if (hit > 0) ground.addScaledVector(_forward, hit)
    ground.normalize()
    const v = this.now
    v.lat = Math.asin(clamp(ground.y, -1, 1)) / RAD
    v.lon = Math.atan2(-ground.z, ground.x) / RAD
    v.range = Math.max(MIN_RANGE * 0.2, hit > 0 ? hit : position.length() - 1)
    localFrame(v.lat, v.lon)
    v.tilt = hit > 0 ? Math.acos(clamp(-_forward.dot(_up), -1, 1)) / RAD : 0
    // Hướng: theo hình chiếu của tia nhìn khi nghiêng, theo cạnh trên màn hình khi nhìn thẳng xuống.
    const along = v.tilt > 1 ? _forward : _screenUp
    v.heading = Math.atan2(along.dot(_east), along.dot(_north)) / RAD
    Object.assign(this.goal, v)
    this.goal.heading = 0
    this.limitGoal()
    this.blendFrom.copy(quaternion)
    this.blend = 0
    this.compose()
  }

  /** Đặt đích zoom (mang quán tính từ Orbit sang). */
  setRangeGoal(range: number) {
    this.goal.range = range
    this.limitGoal()
  }

  /** Đặt góc nhìn: 0 giây = tức thì; xa thì bay vồng lên rồi hạ xuống. */
  goTo(view: SurfaceView, seconds: number) {
    Object.assign(this.goal, view)
    this.limitGoal()
    const from = { ...this.now }
    const to = { ...this.goal }
    to.lon = from.lon + wrap180(to.lon - from.lon)
    to.heading = from.heading + wrap180(to.heading - from.heading)
    Object.assign(this.goal, to)
    if (seconds <= 0) {
      Object.assign(this.now, to)
      this.targetHeight = this.heightAt(to.lat, wrap180(to.lon))
      this.blend = 1
      this.flight = null
      return
    }
    const arc = Math.hypot(
      (to.lat - from.lat) * RAD,
      (to.lon - from.lon) * RAD * Math.cos(((to.lat + from.lat) / 2) * RAD),
    )
    const highest = Math.max(from.range, to.range)
    const hop = arc > highest ? Math.log(Math.min(1, arc) / highest) : 0
    this.flight = { from, to, hop: Math.max(0, hop), seconds, elapsed: 0 }
  }

  /** Về hướng Bắc, nhìn thẳng xuống. */
  resetNorth() {
    this.stopFlight()
    this.goal.heading = Math.round(this.now.heading / 360) * 360
    this.goal.tilt = 0
  }

  setTilt(tilt: number) {
    this.stopFlight()
    this.goal.tilt = clamp(tilt, 0, maxTilt(this.goal.range))
  }

  /** Nhìn theo hướng cho trước ngay frame này, không quán tính (đang ngửa lên trời). */
  aim(heading: number, tilt: number) {
    this.now.heading = this.goal.heading = heading
    this.now.tilt = this.goal.tilt = clamp(tilt, 0, maxTilt(this.now.range))
  }

  /** Nắm kéo bầu trời ở phía trên đường chân trời: đổi hướng nhìn, mặt đất đứng yên. */
  turn(heading: number, tilt: number) {
    this.stopFlight()
    this.goal.heading += heading
    this.goal.tilt += tilt
    this.limitGoal()
  }

  update(input: FrameInput, dt: number, view: ViewInfo) {
    const touched =
      input.rotateX !== 0 ||
      input.rotateY !== 0 ||
      input.panX !== 0 ||
      input.panY !== 0 ||
      input.wheel !== 0 ||
      input.pressed.size > 0
    if (touched) this.stopFlight()
    if (this.flight) this.stepFlight(dt)
    else {
      this.applyInput(input, dt, view)
      this.chase(dt, view.responsiveness)
    }
    const ground = this.heightAt(this.now.lat, wrap180(this.now.lon))
    this.targetHeight = damp(this.targetHeight, ground, 5 * view.responsiveness, dt)
    if (this.blend < 1) {
      this.blend = damp(this.blend, 1, DAMPING.refocus * view.responsiveness, dt)
      if (this.blend > 0.999) this.blend = 1
    }
    this.compose()
    this.keepAboveGround(dt)
  }

  /** Góc nhìn để lưu (đang bay thì là điểm đến; kinh độ chuẩn hoá). */
  snapshot(): SurfaceView {
    const v = this.flight ? this.flight.to : this.goal
    return { ...v, lon: wrap180(v.lon), heading: wrap180(v.heading) }
  }

  /** Dừng bay tại chỗ: đích = tư thế hiện tại. */
  private stopFlight() {
    if (!this.flight) return
    this.flight = null
    Object.assign(this.goal, this.now)
    this.limitGoal()
  }

  private applyInput(input: FrameInput, dt: number, view: ViewInfo) {
    const g = this.goal
    const k = input.keys
    if (input.pressed.has('KeyR')) this.resetNorth()

    let zoom = input.wheel * WHEEL_ZOOM
    if (k.has('KeyW')) zoom -= KEY_ZOOM * dt
    if (k.has('KeyS')) zoom += KEY_ZOOM * dt
    if (zoom !== 0) g.range *= Math.exp(zoom)

    if (input.rotateX !== 0 || input.rotateY !== 0) {
      // Nắm kéo mặt đất. Ở cao, nhanh dần tới tốc độ xoay của Orbit để qua ngưỡng không thấy khác.
      const perPx = (2 * Math.tan(view.fovRad / 2) * this.now.range) / view.heightPx
      const boost = 1 + 2 * clamp(this.now.range, 0, 1)
      const speed = Math.min(perPx * boost, CAMERA_CONFIG.rotateSpeed)
      const h = this.now.heading * RAD
      const side = -input.rotateX * speed
      const ahead = (input.rotateY * speed) / Math.max(0.35, Math.cos(this.now.tilt * RAD))
      const east = side * Math.cos(h) + ahead * Math.sin(h)
      const north = -side * Math.sin(h) + ahead * Math.cos(h)
      g.lat += north / RAD
      g.lon += east / Math.max(0.05, Math.cos(g.lat * RAD)) / RAD
    }

    if (isTurning(input)) {
      g.heading += input.panX * TURN_PER_PX
      g.tilt -= input.panY * TURN_PER_PX
    }
    if (k.has('KeyA')) g.heading -= KEY_TURN * dt
    if (k.has('KeyD')) g.heading += KEY_TURN * dt
    if (k.has('KeyE')) g.tilt -= KEY_TURN * dt
    if (k.has('KeyQ')) g.tilt += KEY_TURN * dt
    this.limitGoal()
  }

  private limitGoal() {
    const g = this.goal
    g.range = clamp(g.range, MIN_RANGE, MAX_RANGE)
    g.lat = clamp(g.lat, -MAX_LAT, MAX_LAT)
    g.tilt = clamp(g.tilt, 0, maxTilt(g.range))
  }

  private chase(dt: number, responsiveness: number) {
    const g = this.goal
    const v = this.now
    const angle = DAMPING.orbitAngle * responsiveness
    v.lat = damp(v.lat, g.lat, angle, dt)
    v.lon = damp(v.lon, g.lon, angle, dt)
    v.tilt = damp(v.tilt, g.tilt, angle * 0.6, dt)
    v.heading = damp(v.heading, g.heading, angle * 0.4, dt)
    v.range = Math.exp(
      damp(Math.log(v.range), Math.log(g.range), DAMPING.orbitRadius * responsiveness, dt),
    )
  }

  private stepFlight(dt: number) {
    const f = this.flight!
    f.elapsed = Math.min(f.seconds, f.elapsed + dt)
    const p = f.elapsed / f.seconds
    const t = p * p * (3 - 2 * p)
    const v = this.now
    const mix = (a: number, b: number) => a + (b - a) * t
    v.lat = mix(f.from.lat, f.to.lat)
    v.lon = mix(f.from.lon, f.to.lon)
    v.heading = mix(f.from.heading, f.to.heading)
    v.range = Math.exp(
      mix(Math.log(f.from.range), Math.log(f.to.range)) + Math.sin(Math.PI * t) * f.hop,
    )
    v.tilt = Math.min(mix(f.from.tilt, f.to.tilt), maxTilt(v.range))
    if (f.elapsed >= f.seconds) this.flight = null
  }

  private compose() {
    const { lat, lon, range, heading, tilt } = this.now
    localFrame(lat, lon)
    const h = heading * RAD
    const t = tilt * RAD
    _ahead.copy(_north).multiplyScalar(Math.cos(h)).addScaledVector(_east, Math.sin(h))
    _forward.copy(_up).multiplyScalar(-Math.cos(t)).addScaledVector(_ahead, Math.sin(t))
    _screenUp.copy(_ahead).multiplyScalar(Math.cos(t)).addScaledVector(_up, Math.sin(t))
    _right.crossVectors(_forward, _screenUp)
    this.position
      .copy(_up)
      .multiplyScalar(1 + this.targetHeight)
      .addScaledVector(_forward, -range)
    this.quaternion.setFromRotationMatrix(
      _m.makeBasis(_right, _screenUp, _ahead.copy(_forward).negate()),
    )
    if (this.blend < 1) {
      const s = this.blend * this.blend * (3 - 2 * this.blend)
      _q.copy(this.quaternion)
      this.quaternion.copy(this.blendFrom).slerp(_q, s)
    }
  }

  private keepAboveGround(dt: number) {
    const p = this.position
    const r = p.length()
    const ground = this.heightAt(
      Math.asin(clamp(p.y / r, -1, 1)) / RAD,
      Math.atan2(-p.z, p.x) / RAD,
    )
    const need = Math.max(0, ground + CLEARANCE - (r - 1))
    // Nâng ngay khi sắp chạm đất, hạ từ từ khi đã qua.
    this.lift = need > this.lift ? need : damp(this.lift, need, 3, dt)
    if (this.lift > 0) p.multiplyScalar((r + this.lift) / r)
  }
}
