import { PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { useSkyStore } from '@/stores/useSkyStore'
import type { ViewInfo } from './FreeCameraModel'
import type { DragStart, FrameInput } from './InputController'
import { SkyCameraModel, skyDegPerPx } from './SkyCameraModel'
import { skyViewpoint } from './skyViewpoint'
import {
  groundAxes,
  isTurning,
  KEY_TURN,
  MAX_TILT,
  TURN_PER_PX,
  type SurfaceCameraModel,
  type SurfaceView,
} from './SurfaceCameraModel'
import { getSystemNavigator } from './systemScale'

/** Ngửa lên trời được khi cách điểm nhìn dưới mức này (bán kính thiên thể, ~510 km). */
const SKY_REACH = 0.08
/** Xa hơn mức này (~50 km) thì vừa ngửa lên vừa hạ xuống cho sát mặt đất. */
const SKY_RANGE = 0.008
/** Độ cao nhìn thấp nhất của phần trời = góc nghiêng lớn nhất của phần đất. */
const EDGE_ALT = MAX_TILT - 90
/** Cúi quá mức này mới trả lại camera mặt đất (trễ 2° để không chập chờn ở ranh giới). */
const EXIT_ALT = EDGE_ALT - 2
/** Nghiêng từ mức này thì tải trước sao và dải Ngân Hà. */
const WARM_TILT = 50
/** Trời đổi từ không gian sang bầu trời trong chừng này giây. */
const FADE_SECONDS = 0.45
/** Đứng yên chừng này giây thì coi là góc nhìn người dùng đã chọn (ESC quay về đó). */
const REST_SECONDS = 0.4

const NO_KEYS: ReadonlySet<string> = new Set()
const IDLE: FrameInput = {
  keys: NO_KEYS,
  pressed: NO_KEYS,
  rotateX: 0,
  rotateY: 0,
  panX: 0,
  panY: 0,
  wheel: 0,
}

const _ray = new Vector3()
const _body = new Quaternion()
const _axes = new Quaternion()
const _sky = new Quaternion()

interface Session {
  /** Góc nhìn mặt đất để quay về khi bấm ESC, và để lưu phiên. */
  back: SurfaceView
  /** Đang tự cúi về `back`. */
  leaving: boolean
  /** Đã tới gần chân trời: giao diện và bầu trời hiện ra. */
  shown: boolean
}

/**
 * Nối camera mặt đất với bầu trời: ngửa quá góc nghiêng lớn nhất thì nhìn lên trời, cúi xuống thì về
 * mặt đất, vẫn quanh đúng điểm đang xem. Không có chế độ nào cho người dùng bật tắt.
 */
export class SkyGaze {
  readonly camera = new SkyCameraModel()
  private readonly surface: SurfaceCameraModel
  private session: Session | null = null
  private rest = { tilt: 0, heading: 0 }
  private still = 0
  private dragSeen: DragStart | null = null
  /** Cú kéo đang nắm bầu trời (không phải mặt đất): giữ nguyên nghĩa tới khi thả. */
  private skyDrag: DragStart | null = null
  private fade = 0

  constructor(surface: SurfaceCameraModel) {
    this.surface = surface
  }

  get active(): boolean {
    return this.session !== null
  }

  /** Góc nhìn mặt đất tương ứng (để lưu) khi đang nhìn trời. */
  get back(): SurfaceView | null {
    return this.session ? { ...this.session.back } : null
  }

  /** Mỗi frame ở mặt đất: nhận phần nhập liệu dành cho việc ngửa lên, trả phần còn lại cho mặt đất. */
  steer(
    frame: FrameInput,
    dt: number,
    view: ViewInfo,
    baseFov: number,
    canvas: PerspectiveCamera,
  ): FrameInput {
    const drag = frame.dragStart ?? null
    if (this.session) {
      this.dragSeen = this.skyDrag = drag
      this.lookAround(this.session, frame, dt, view, baseFov)
      return IDLE
    }
    const { surface } = this
    const reachable = surface.goal.range <= SKY_REACH && !surface.flying
    skyViewpoint.warm = reachable && surface.now.tilt > WARM_TILT
    if (drag !== this.dragSeen) {
      this.dragSeen = drag
      this.skyDrag = drag && reachable && this.isSky(drag, canvas) ? drag : null
    }
    this.trackRest(frame, dt)
    if (!reachable) return frame

    let heading = 0
    let tilt = 0
    const pulling = drag !== null && this.skyDrag === drag
    if (pulling) {
      const perPx = skyDegPerPx(canvas.fov, view.heightPx)
      heading = -frame.rotateX * perPx
      tilt = frame.rotateY * perPx
    }
    const turning = isTurning(frame)
    const rise =
      tilt +
      (turning ? -frame.panY * TURN_PER_PX : 0) +
      ((frame.keys.has('KeyQ') ? 1 : 0) - (frame.keys.has('KeyE') ? 1 : 0)) * KEY_TURN * dt
    const { now, goal } = surface
    if (rise > 0 && goal.tilt + rise > MAX_TILT) {
      this.session = {
        back: { ...surface.snapshot(), ...this.rest },
        leaving: false,
        shown: false,
      }
      this.camera.start(
        { az: now.heading, alt: now.tilt - 90 },
        {
          az: goal.heading + heading + (turning ? frame.panX * TURN_PER_PX : 0),
          alt: goal.tilt + rise - 90,
        },
        canvas.fov,
        baseFov,
      )
      surface.setRangeGoal(Math.min(goal.range, SKY_RANGE))
      return IDLE
    }
    if (!pulling) return frame
    if (heading !== 0 || tilt !== 0) surface.turn(heading, tilt)
    return { ...frame, rotateX: 0, rotateY: 0 }
  }

  private lookAround(s: Session, frame: FrameInput, dt: number, view: ViewInfo, baseFov: number) {
    const { surface, camera } = this
    camera.setBaseFov(baseFov)
    if (camera.update(frame, dt, view)) s.leaving = false
    const { now, goal } = camera
    const down = goal.alt <= EXIT_ALT && now.alt <= EDGE_ALT
    surface.aim(now.az, now.alt + 90)
    if (down || (s.leaving && now.alt <= EDGE_ALT + 0.2)) {
      surface.turn(goal.az - now.az, goal.alt - Math.min(now.alt, EDGE_ALT))
      this.drop()
    } else if (!s.shown && now.alt > EXIT_ALT) {
      s.shown = true
      useSkyStore.getState().enter({ lat: surface.goal.lat, lon: surface.goal.lon })
    }
  }

  /** ESC: tự cúi xuống, về góc nhìn mặt đất trước khi ngửa lên. */
  leave() {
    const s = this.session
    if (!s) return
    s.leaving = true
    this.camera.lookAt({ az: s.back.heading, alt: s.back.tilt - 90 })
    this.camera.resetFov()
    this.surface.setRangeGoal(s.back.range)
  }

  /** Thôi nhìn trời ngay (sắp bay đi nơi khác, đổi chế độ camera); bầu trời tự mờ đi. */
  drop() {
    if (!this.session) return
    this.session = null
    useSkyStore.getState().leave()
  }

  /** Đang nhìn trời: đổi chỗ đứng, giữ hướng nhìn. */
  moveTo(lat: number, lon: number) {
    const s = this.session
    if (!s) return
    const { goal } = this.surface
    this.surface.goTo({ ...goal, lat, lon }, 0)
    Object.assign(s.back, { lat, lon })
    skyViewpoint.ready = false
    useSkyStore.getState().setPlace({ lat, lon })
  }

  /** Hướng camera trong trục cảnh theo hệ quay của Trái Đất (mặt đất vẽ theo hệ này). */
  orientation(bodyFrame: Quaternion, out: Quaternion) {
    const { lat, lon } = this.surface.now
    groundAxes(lat, lon, _axes)
    out.copy(bodyFrame).multiply(_axes).multiply(this.camera.quaternion)
  }

  /** Cuối mỗi frame: mức hiện của bầu trời. `visible` = cảnh Trái Đất đang được vẽ. */
  step(dt: number, visible: boolean) {
    const s = this.session
    const v = skyViewpoint
    if (!visible) this.fade = 0
    const needed = visible && (s !== null || this.fade > 0)
    if (needed && !v.needed) v.ready = false
    v.needed = needed
    if (s) {
      v.lat = this.surface.now.lat
      v.lon = this.surface.now.lon
    }
    const step = dt / FADE_SECONDS
    if (!s?.shown) this.fade = Math.max(0, this.fade - step)
    else if (v.ready) this.fade = Math.min(1, this.fade + step)
    v.fade = this.fade * this.fade * (3 - 2 * this.fade)
    useSkyStore.getState().setCovered(this.fade === 1)
  }

  /**
   * Bầu trời tính theo thiên văn, mặt đất theo mô hình tự quay của cảnh hệ: lệch nhau dưới một độ.
   * Camera thiên hà (vẽ bầu trời) chuyển dần sang hệ thiên văn theo mức hiện.
   */
  alignToSky(camera: PerspectiveCamera) {
    const v = skyViewpoint
    const earth = v.fade > 0 && v.ready ? getSystemNavigator()?.surface('earth') : null
    if (!earth) return
    earth.frame(_body)
    _body.multiply(groundAxes(v.lat, v.lon, _axes)).invert()
    _sky.copy(v.frame).multiply(_body).multiply(camera.quaternion).normalize()
    camera.quaternion.slerp(_sky, v.fade)
  }

  /** Điểm trên màn hình nằm phía trên đường chân trời. */
  private isSky(point: DragStart, canvas: PerspectiveCamera): boolean {
    const tan = Math.tan((canvas.fov * Math.PI) / 360)
    const { position, quaternion } = this.surface
    _ray
      .set(point.x * tan * canvas.aspect, point.y * tan, -1)
      .normalize()
      .applyQuaternion(quaternion)
    const b = position.dot(_ray)
    return b >= 0 || b * b < position.lengthSq() - 1
  }

  private trackRest(frame: FrameInput, dt: number) {
    const { now, goal, flying } = this.surface
    const idle =
      !flying &&
      frame.keys.size === 0 &&
      !frame.dragStart &&
      frame.rotateX === 0 &&
      frame.rotateY === 0 &&
      frame.panX === 0 &&
      frame.panY === 0 &&
      frame.wheel === 0 &&
      Math.abs(goal.tilt - now.tilt) < 0.5 &&
      Math.abs(goal.heading - now.heading) < 0.5
    this.still = idle ? this.still + dt : 0
    if (this.still >= REST_SECONDS) this.rest = { tilt: goal.tilt, heading: goal.heading }
  }
}
