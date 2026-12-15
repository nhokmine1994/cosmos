import type { RootState } from '@react-three/fiber'
import { PerspectiveCamera, Vector3, type Camera } from 'three'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CameraMode } from '@/types/app'
import { REDUCED_MOTION_RESPONSIVENESS, type GalaxyBounds } from './cameraConfig'
import { CameraFlight } from './cameraFlight'
import { OVERVIEW_POSE, splashPose, type CameraPose } from './cinematicPoses'
import { FreeCameraModel, type ViewInfo } from './FreeCameraModel'
import { InputController, type FrameInput } from './InputController'
import { OrbitCameraModel, type OrbitLimits } from './OrbitCameraModel'
import { emitPointerClick, emitPointerHover } from './pointerBus'
import type { CameraRigApi, CameraView } from './rigApi'
import {
  getSystemNavigator,
  SYSTEM_ENTER_UNITS,
  SYSTEM_EXIT_AU,
  systemViewpoint,
  UNITS_PER_AU,
} from './systemScale'

/** dt tối đa mỗi frame: tab bị treo/giật không làm camera nhảy xa. */
const MAX_DT = 0.1
/** Thời gian bay vào sau màn hình chào (giây). */
const INTRO_SECONDS = 4.5
/** Bay từ thiên hà về sát Mặt Trời (trước khi vào hệ): dừng ở nửa ngưỡng vào. */
const SUN_APPROACH_UNITS = SYSTEM_ENTER_UNITS * 0.5
/** Bay ra khỏi hệ: dừng ở 1,3 lần ngưỡng ra. */
const SYSTEM_LEAVE_AU = SYSTEM_EXIT_AU * 1.3

const _v = new Vector3()
const _w = new Vector3()
const _dir = new Vector3()

function applyPose(camera: Camera, pose: CameraPose, offset?: Vector3) {
  camera.position.set(...pose.position)
  _v.set(...pose.target)
  if (offset) {
    camera.position.add(offset)
    _v.add(offset)
  }
  camera.lookAt(_v)
}

/** Người dùng đang tự điều khiển (kéo, lăn, bấm phím) → nhường quyền, huỷ chuyến bay. */
function hasUserInput(frame: FrameInput): boolean {
  return (
    frame.pressed.size > 0 ||
    frame.rotateX !== 0 ||
    frame.rotateY !== 0 ||
    frame.panX !== 0 ||
    frame.panY !== 0 ||
    frame.wheel !== 0
  )
}

/** Thời gian bay theo tỉ lệ khoảng cách đầu / cuối (bay xa lâu hơn, có trần). */
function flightSeconds(from: number, to: number, max = 4.5): number {
  const ratio = Math.max(1, from / Math.max(to, 1e-12))
  return Math.min(max, Math.max(1.2, 1.2 + 0.55 * Math.log10(ratio)))
}

/**
 * Toàn bộ logic camera (không React): input → model Free/Orbit → camera; bay tự động; hai thang đo.
 *
 * Thang `galaxy`: điều khiển camera của canvas (đơn vị 100 ly).
 * Thang `system`: điều khiển một camera ảo theo AU quanh "neo" (thiên thể đang Focus, bám theo nó
 * khi nó chuyển động); camera canvas được đặt tại Mặt Trời + vị trí đó (thiên hà làm bầu trời nền),
 * còn cảnh Hệ Mặt Trời đọc `systemViewpoint` để vẽ với floating origin.
 */
export class CameraController {
  readonly input = new InputController()
  private readonly camera: Camera
  private readonly origin: Vector3
  private readonly free: FreeCameraModel
  private readonly orbit: OrbitCameraModel
  private readonly sysLimits: OrbitLimits = {
    minRadius: 1e-6,
    maxDistance: SYSTEM_EXIT_AU * 3,
    maxTargetDistance: 5_000,
  }
  private readonly sysOrbit = new OrbitCameraModel(this.sysLimits)
  /** Camera ảo của thang hệ (AU, float64). */
  private readonly sysCam = new PerspectiveCamera()
  private activeMode: CameraMode | null = null
  private splashTime = 0
  private flight: CameraFlight | null = null
  /** Chuyến bay trong hệ, toạ độ tương đối neo. */
  private sysFlight: CameraFlight | null = null
  private readonly orbitCenter = new Vector3()
  private lastPhase = useUiStore.getState().phase
  private scaleMode: 'galaxy' | 'system' = 'galaxy'
  private anchor = 'sun'
  private readonly anchorPos = new Vector3()
  /** Bán kính hiển thị của neo ở frame trước: đổi thang kích thước → co giãn khoảng cách camera theo. */
  private anchorRadius = 0
  /** Việc cần làm ngay khi đã vào hệ (bay tới thiên thể / góc nhìn đã lưu). */
  private pendingSystem: (() => void) | null = null
  private pendingGalaxy: { pose: CameraPose; seconds: number } | null = null
  /** Bán kính Orbit đích mang sang sau khi đổi thang (giữ quán tính zoom). */
  private carriedRadius: number | null = null
  private freeNoticeShown = false

  constructor(camera: Camera, bounds: GalaxyBounds, maxDistance: number, origin: Vector3) {
    this.camera = camera
    this.origin = origin
    this.free = new FreeCameraModel(bounds, maxDistance)
    // minRadius nhỏ (0,4 ly) để zoom tới ngưỡng vào Hệ Mặt Trời và quay quanh một ngôi sao.
    this.orbit = new OrbitCameraModel({
      minRadius: SUN_APPROACH_UNITS * 0.8,
      maxDistance,
      maxTargetDistance: bounds.radius,
    })
    this.input.onClick = emitPointerClick
    this.input.onHover = emitPointerHover
  }

  api(): CameraRigApi {
    return {
      setPose: (position, target = [0, 0, 0]) => {
        if (this.scaleMode === 'system') this.exitSystem()
        this.flight = null
        this.camera.position.set(...position)
        this.camera.lookAt(_v.set(...target))
        this.orbitCenter.set(...target)
        this.activeMode = null
      },
      flyTo: (pose, seconds) => {
        if (this.scaleMode === 'system') {
          // Ra khỏi hệ trước (bay lùi về phía Mặt Trời), rồi bay tiếp trong thiên hà.
          this.pendingGalaxy = { pose, seconds }
          this.startSystemFlight('sun', SYSTEM_LEAVE_AU, 2)
          return
        }
        this.flight = new CameraFlight(this.galaxyPose(), pose, seconds)
        this.orbitCenter.set(...pose.target)
      },
      skipFlight: () => {
        if (this.flight) applyPose(this.camera, this.flight.to)
        if (this.sysFlight) applyPose(this.sysCam, this.sysFlight.to, this.anchorPos)
        this.finishFlight()
        this.finishSystemFlight()
      },
      getPose: () => this.galaxyPose(),
      focusSystemBody: (id, distanceAu) => {
        this.pendingGalaxy = null
        if (this.scaleMode === 'system') {
          this.startBodyFlight(id, distanceAu)
          return
        }
        this.pendingSystem = () => this.startBodyFlight(id, distanceAu)
        this.approachSun()
      },
      scale: () => this.scaleMode,
      getView: () => this.getView(),
      setView: (view, seconds = 0) => this.setView(view, seconds),
    }
  }

  /** Bay từ thiên hà tới sát Mặt Trời (theo hướng hiện tại); tới ngưỡng thì vào hệ. */
  private approachSun(seconds?: number) {
    const from = this.galaxyPose()
    _dir.subVectors(this.camera.position, this.origin)
    const dist = _dir.length()
    if (dist < 1e-9) _dir.set(0, 0.45, 0.89)
    _dir.normalize()
    const to: CameraPose = {
      position: _v.copy(this.origin).addScaledVector(_dir, SUN_APPROACH_UNITS).toArray(),
      target: this.origin.toArray(),
    }
    useAppStore.getState().setCameraMode('orbit')
    this.flight = new CameraFlight(from, to, seconds ?? this.flightTime(dist, SUN_APPROACH_UNITS))
    this.orbitCenter.copy(this.origin)
  }

  private getView(): CameraView {
    if (this.scaleMode === 'system') {
      const f = this.sysFlight
      if (f && !this.pendingGalaxy) {
        return {
          scale: 'system',
          anchor: this.anchor,
          position: [...f.to.position],
          target: [...f.to.target],
        }
      }
      return {
        scale: 'system',
        anchor: this.anchor,
        position: _v.subVectors(this.sysCam.position, this.anchorPos).toArray(),
        target: _w.subVectors(this.sysOrbit.target, this.anchorPos).toArray(),
      }
    }
    const mode = useAppStore.getState().cameraMode
    const pose = this.flight ? this.flight.to : this.galaxyPose()
    return {
      scale: 'galaxy',
      mode,
      position: [...pose.position],
      target: mode === 'orbit' && !this.flight ? this.orbitCenter.toArray() : [...pose.target],
    }
  }

  private setView(view: CameraView, seconds: number) {
    this.pendingSystem = null
    this.pendingGalaxy = null
    if (view.scale === 'galaxy') {
      useAppStore.getState().setCameraMode(view.mode)
      const pose: CameraPose = { position: view.position, target: view.target }
      if (this.scaleMode === 'system') {
        if (seconds > 0) {
          this.pendingGalaxy = { pose, seconds }
          this.startSystemFlight('sun', SYSTEM_LEAVE_AU, Math.min(2, seconds))
          return
        }
        this.exitSystem()
      }
      this.orbitCenter.set(...view.target)
      if (seconds > 0) {
        this.flight = new CameraFlight(this.galaxyPose(), pose, seconds)
        return
      }
      this.flight = null
      this.activeMode = null
      applyPose(this.camera, pose)
      return
    }
    const go = () => {
      const anchorPos = new Vector3()
      if (!getSystemNavigator()?.bodyPosition(view.anchor, anchorPos)) return
      this.beginSystemFlight(
        view.anchor,
        anchorPos,
        { position: view.position, target: view.target },
        seconds,
      )
    }
    if (this.scaleMode === 'system') {
      go()
      return
    }
    if (seconds > 0) {
      this.pendingSystem = go
      this.approachSun(Math.min(seconds, 3))
      return
    }
    // Tức thì: đặt camera thiên hà sát Mặt Trời, vào hệ, rồi tới góc nhìn.
    this.flight = null
    this.camera.position
      .copy(this.origin)
      .add(_v.set(0, 0.45, 0.89).multiplyScalar(SUN_APPROACH_UNITS))
    this.camera.lookAt(this.origin)
    this.activeMode = null
    if (!getSystemNavigator()) return
    this.enterSystem()
    go()
  }

  update(state: RootState, delta: number) {
    const dt = Math.min(delta, MAX_DT)
    const frame = this.input.consume()
    const ui = useUiStore.getState()
    const store = useAppStore.getState()
    const camera = this.camera

    if (ui.phase === 'splash') {
      // Màn hình chào: bỏ qua input, camera tự trôi. Model sẽ đồng bộ lại khi người dùng vào.
      this.splashTime += dt
      applyPose(camera, splashPose(this.splashTime))
      this.activeMode = null
      this.lastPhase = ui.phase
      return
    }
    if (this.lastPhase === 'splash' && ui.phase === 'intro') {
      // Bay từ camera nền vào góc nhìn tổng thể; giảm chuyển động → tới ngay.
      this.orbitCenter.set(...OVERVIEW_POSE.target)
      this.flight = new CameraFlight(
        splashPose(this.splashTime),
        OVERVIEW_POSE,
        store.settings.reducedMotion ? 0 : INTRO_SECONDS,
      )
    }
    this.lastPhase = ui.phase

    const view: ViewInfo = {
      fovRad: ((camera instanceof PerspectiveCamera ? camera.fov : 60) * Math.PI) / 180,
      heightPx: state.size.height,
      responsiveness: store.settings.reducedMotion ? REDUCED_MOTION_RESPONSIVENESS : 1,
    }

    if (this.scaleMode === 'system') {
      this.updateSystem(frame, dt, view)
      return
    }

    const f = this.flight
    if (f) {
      if (hasUserInput(frame)) {
        // Người dùng cầm lái giữa chừng: dừng tại chỗ, model nhận camera hiện tại.
        this.pendingSystem = null
        this.finishFlight()
      } else {
        applyPose(camera, f.step(dt))
        if (f.done) this.finishFlight()
        this.checkEnterSystem()
        return
      }
    } else if (ui.phase === 'intro') {
      this.finishFlight()
    }

    if (frame.pressed.has('KeyC')) store.toggleCameraMode()

    const mode = useAppStore.getState().cameraMode
    if (mode !== this.activeMode) {
      if (mode === 'orbit') {
        this.orbit.syncFrom(camera, this.orbitCenter)
        if (this.carriedRadius !== null) this.orbit.setRadiusGoal(this.carriedRadius)
      } else this.free.syncFrom(camera)
      this.carriedRadius = null
      this.activeMode = mode
    }
    const model = mode === 'orbit' ? this.orbit : this.free
    model.update(frame, dt, view)
    model.applyTo(camera)
    this.checkEnterSystem()
  }

  /** Kết thúc chuyến bay thiên hà: model nhận lại camera, intro chuyển sang explore. */
  private finishFlight() {
    this.flight = null
    this.activeMode = null
    const ui = useUiStore.getState()
    if (ui.phase === 'intro') ui.setPhase('explore')
  }

  private finishSystemFlight() {
    const f = this.sysFlight
    if (!f) return
    this.sysFlight = null
    this.sysOrbit.syncFrom(this.sysCam, _w.set(...f.to.target).add(this.anchorPos))
  }

  private flightTime(from: number, to: number, max?: number): number {
    return useAppStore.getState().settings.reducedMotion ? 0 : flightSeconds(from, to, max)
  }

  /** Tư thế (thang thiên hà) để tính chuyến bay / hiển thị khoảng cách. */
  private galaxyPose(): CameraPose {
    if (this.scaleMode === 'system') {
      return {
        position: this.camera.position.toArray(),
        target: _v
          .copy(this.sysOrbit.target)
          .multiplyScalar(UNITS_PER_AU)
          .add(this.origin)
          .toArray(),
      }
    }
    this.camera.getWorldDirection(_dir)
    const d = Math.max(1e-3, _w.copy(this.orbitCenter).sub(this.camera.position).dot(_dir))
    return {
      position: this.camera.position.toArray(),
      target: _w.copy(this.camera.position).addScaledVector(_dir, d).toArray(),
    }
  }

  /** Đủ gần Mặt Trời (và không đang bay) → vào thang hệ. */
  private checkEnterSystem() {
    if (this.flight || !getSystemNavigator()) return
    if (this.camera.position.distanceTo(this.origin) >= SYSTEM_ENTER_UNITS) return
    this.enterSystem()
  }

  private enterSystem() {
    const store = useAppStore.getState()
    const orbiting = this.activeMode === 'orbit' && this.orbitCenter.distanceTo(this.origin) < 1e-6
    this.sysCam.position.subVectors(this.camera.position, this.origin).divideScalar(UNITS_PER_AU)
    this.sysCam.quaternion.copy(this.camera.quaternion)
    this.anchor = 'sun'
    this.anchorRadius = 0
    this.anchorPos.set(0, 0, 0)
    this.sysOrbit.syncFrom(this.sysCam, this.anchorPos)
    if (orbiting) this.sysOrbit.setRadiusGoal(this.orbit.radiusGoal / UNITS_PER_AU)
    this.sysFlight = null
    this.scaleMode = 'system'
    this.writeViewpoint()
    systemViewpoint.active = true
    store.setCameraMode('orbit')
    store.setViewMode('solar-system')
  }

  private exitSystem() {
    this.camera.position.copy(this.sysCam.position).multiplyScalar(UNITS_PER_AU).add(this.origin)
    this.camera.quaternion.copy(this.sysCam.quaternion)
    this.orbitCenter.copy(this.origin)
    const next = this.pendingGalaxy
    // Rời hệ bằng cách zoom tay: giữ quán tính zoom. Rời để bay tới nơi khác: không.
    this.carriedRadius =
      this.anchor === 'sun' && !next ? this.sysOrbit.radiusGoal * UNITS_PER_AU : null
    this.activeMode = null
    this.sysFlight = null
    this.scaleMode = 'galaxy'
    systemViewpoint.active = false
    useAppStore.getState().setViewMode('galaxy')
    this.pendingGalaxy = null
    if (next) {
      this.flight = new CameraFlight(this.galaxyPose(), next.pose, next.seconds)
      this.orbitCenter.set(...next.pose.target)
    }
  }

  private updateSystem(frame: FrameInput, dt: number, view: ViewInfo) {
    const nav = getSystemNavigator()
    if (!nav) {
      this.exitSystem()
      return
    }
    // Bám theo neo: neo dịch chuyển bao nhiêu, camera và điểm nhìn dịch bấy nhiêu.
    if (nav.bodyPosition(this.anchor, _v)) {
      _w.subVectors(_v, this.anchorPos)
      this.anchorPos.copy(_v)
      this.sysOrbit.translate(_w)
      if (!this.sysFlight) this.sysCam.position.add(_w)
    }
    const anchorRadius = nav.bodyRadius(this.anchor)
    if (this.anchor !== 'sun' && this.anchorRadius > 0 && anchorRadius !== this.anchorRadius) {
      // Giữ kích thước biểu kiến của thiên thể khi chuyển phóng đại ↔ thật.
      const k = anchorRadius / this.anchorRadius
      this.sysOrbit.scaleRadius(k)
      if (this.sysFlight)
        this.sysFlight.to.position = this.sysFlight.to.position.map(
          (v) => v * k,
        ) as CameraPose['position']
    }
    this.anchorRadius = anchorRadius
    this.sysLimits.minRadius = Math.max(anchorRadius * 1.08, 1e-7)

    const f = this.sysFlight
    if (f) {
      if (hasUserInput(frame)) {
        this.pendingSystem = null
        this.pendingGalaxy = null
        this.finishSystemFlight()
      } else {
        applyPose(this.sysCam, f.step(dt), this.anchorPos)
        if (f.done) this.finishSystemFlight()
      }
    }
    if (!this.sysFlight) {
      const store = useAppStore.getState()
      if (frame.pressed.has('KeyC') || store.cameraMode !== 'orbit') {
        store.setCameraMode('orbit')
        if (!this.freeNoticeShown) {
          useUiStore
            .getState()
            .notify(
              'Trong Hệ Mặt Trời camera luôn ở chế độ Orbit quanh thiên thể đang chọn.',
              'free',
            )
          this.freeNoticeShown = true
        }
      }
      if (!f) {
        this.sysOrbit.update(frame, dt, view)
        this.sysOrbit.applyTo(this.sysCam)
      }
      if (this.pendingSystem) {
        const next = this.pendingSystem
        this.pendingSystem = null
        next()
      } else if (this.sysCam.position.length() > SYSTEM_EXIT_AU) {
        this.exitSystem()
        return
      }
    }
    this.writeViewpoint()
  }

  /** Bay tới thiên thể, nhìn từ phía camera hơi lệch về phía Mặt Trời (thấy mặt được chiếu sáng). */
  private startBodyFlight(id: string, distanceAu?: number) {
    const nav = getSystemNavigator()
    if (!nav || !nav.bodyPosition(id, _v)) return
    const body = _v.clone()
    _dir.subVectors(this.sysCam.position, body)
    if (_dir.lengthSq() < 1e-20) _dir.set(0, 0.45, 0.89)
    _dir.normalize()
    if (id !== 'sun' && body.lengthSq() > 0) {
      // Nghiêng mạnh về phía Mặt Trời → thấy mặt ngày (pha khuyết lồi), hơi lệch để có bóng.
      _dir.addScaledVector(_w.copy(body).negate().normalize(), 2.2).normalize()
    }
    const d = distanceAu ?? nav.focusDistance(id)
    this.beginSystemFlight(id, body, {
      position: _dir.multiplyScalar(d).toArray(),
      target: [0, 0, 0],
    })
  }

  /** Bay ra xa Mặt Trời theo hướng hiện tại (rời hệ). */
  private startSystemFlight(anchor: string, distance: number, seconds: number) {
    _dir.copy(this.sysCam.position)
    if (_dir.lengthSq() < 1e-20) _dir.set(0, 0.45, 0.89)
    _dir.normalize().multiplyScalar(distance)
    this.beginSystemFlight(
      anchor,
      new Vector3(),
      { position: _dir.toArray(), target: [0, 0, 0] },
      seconds,
    )
  }

  /** Bay trong hệ tới tư thế `to` (tương đối neo). Không có `seconds` → theo quãng đường. */
  private beginSystemFlight(anchor: string, anchorPos: Vector3, to: CameraPose, seconds?: number) {
    const from: CameraPose = {
      position: _v.subVectors(this.sysCam.position, anchorPos).toArray(),
      target: _w.subVectors(this.sysOrbit.target, anchorPos).toArray(),
    }
    const startDistance = Math.hypot(...from.position)
    this.anchor = anchor
    this.anchorRadius = 0
    this.anchorPos.copy(anchorPos)
    const distance = Math.hypot(...to.position.map((v, k) => v - to.target[k]))
    this.sysFlight = new CameraFlight(from, to, seconds ?? this.flightTime(startDistance, distance))
  }

  private writeViewpoint() {
    systemViewpoint.position.copy(this.sysCam.position)
    systemViewpoint.quaternion.copy(this.sysCam.quaternion)
    // Camera thiên hà đứng tại Mặt Trời + vị trí camera hệ (thiên hà làm bầu trời nền).
    this.camera.position.copy(this.sysCam.position).multiplyScalar(UNITS_PER_AU).add(this.origin)
    this.camera.quaternion.copy(this.sysCam.quaternion)
  }
}
