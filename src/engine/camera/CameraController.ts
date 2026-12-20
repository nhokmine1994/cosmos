import { mapCameraKey } from '@/features/keybindings'
import type { RootState } from '@react-three/fiber'
import { Matrix4, PerspectiveCamera, Quaternion, Vector3, type Camera } from 'three'
import { useAppStore } from '@/stores/useAppStore'
import { useCinematicStore } from '@/stores/useCinematicStore'
import { useSkyStore } from '@/stores/useSkyStore'
import { useSurfaceStore } from '@/stores/useSurfaceStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CameraMode } from '@/types/app'
import { REDUCED_MOTION_RESPONSIVENESS, type GalaxyBounds } from './cameraConfig'
import { CameraFlight } from './cameraFlight'
import { OVERVIEW_POSE, splashPose, type CameraPose } from './cinematicPoses'
import { CINEMATIC_STOPS } from './cinematicTour'
import { FreeCameraModel, type ViewInfo } from './FreeCameraModel'
import { InputController, type FrameInput } from './InputController'
import { OrbitCameraModel, SIDE_PHI, TOP_PHI, type OrbitLimits } from './OrbitCameraModel'
import { emitPointerClick, emitPointerHover, emitPointerMultiTap } from './pointerBus'
import { fovForAspect } from './fov'
import type { CameraRigApi, CameraView, SkySite } from './rigApi'
import { SkyCameraModel } from './SkyCameraModel'
import {
  SURFACE_ENTER,
  SURFACE_EXIT,
  SurfaceCameraModel,
  type SurfaceView,
} from './SurfaceCameraModel'
import {
  getSystemDirectory,
  getSystemNavigator,
  SYSTEM_ENTER_UNITS,
  SYSTEM_EXIT_AU,
  systemViewpoint,
  UNITS_PER_AU,
  type SurfaceBody,
} from './systemScale'
import { t } from '@/i18n'

/** dt tối đa mỗi frame: tab bị treo/giật không làm camera nhảy xa. */
const MAX_DT = 0.1
/** Thời gian bay vào sau màn hình chào (giây). */
const INTRO_SECONDS = 4.5
/** Bay từ thiên hà về sát sao chủ (trước khi vào hệ): dừng ở nửa ngưỡng vào. */
const SUN_APPROACH_UNITS = SYSTEM_ENTER_UNITS * 0.5
/**
 * Chuyến bay luôn giữ chân trời thẳng. Cất cánh khi đang nhìn hướng khác (nghiêng trên mặt đất, lộn
 * ngược sau khi xoay qua cực): quay dần từ hướng đang nhìn sang hướng của chuyến bay (giây).
 */
const TAKEOFF_TURN_SECONDS = 1
/** Lệch dưới mức này (rad) thì không cần quay dần. */
const TAKEOFF_MIN_ANGLE = 0.02
/** Bay tới một góc nhìn mặt đất: dừng trên cao ở khoảng cách này (bán kính) rồi hạ xuống. */
const DESCENT_START = SURFACE_ENTER * 0.95
/** Bay ra khỏi hệ: dừng ở 1,3 lần ngưỡng ra. */
const SYSTEM_LEAVE_AU = SYSTEM_EXIT_AU * 1.3

const _v = new Vector3()
const _w = new Vector3()
const _dir = new Vector3()
const _frame = new Quaternion()
const _look = new Quaternion()
const _m = new Matrix4()
const _eye = new Vector3()
const _at = new Vector3()
const WORLD_UP = new Vector3(0, 1, 0)

/** Việc làm sau khi ra khỏi hệ: bay tới tư thế, hoặc tiến về một sao chủ khác. */
type GalaxyNext = { pose: CameraPose; seconds: number } | { approach: string; seconds?: number }

function applyPose(camera: Camera, pose: CameraPose, offset?: Vector3) {
  camera.position.set(...pose.position)
  _v.set(...pose.target)
  if (offset) {
    camera.position.add(offset)
    _v.add(offset)
  }
  camera.lookAt(_v)
}

/** Các phím điều khiển camera (dùng để ngắt Cinematic Mode; bỏ qua phím UI như V, H, Tab, Space). */
const CAMERA_INTERRUPT_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyQ',
  'KeyE',
  'KeyR',
  'KeyC',
  'KeyF',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
])

/** Người dùng đang thao tác camera (kéo, lăn, bấm phím di chuyển) — ngắt Cinematic Mode. */
export function hasCameraInterrupt(frame: FrameInput): boolean {
  if (
    frame.rotateX !== 0 ||
    frame.rotateY !== 0 ||
    frame.panX !== 0 ||
    frame.panY !== 0 ||
    frame.wheel !== 0
  ) {
    return true
  }
  for (const code of frame.pressed) {
    if (CAMERA_INTERRUPT_KEYS.has(code)) return true
  }
  return false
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

/** Áp ràng buộc góc nhìn (Top / Side / Follow / Orbit) lên OrbitCameraModel. */
function applyOrbitMode(model: OrbitCameraModel, mode: CameraMode) {
  if (mode === 'top') {
    model.setPhiLock(TOP_PHI)
    model.panLocked = false
  } else if (mode === 'side') {
    model.setPhiLock(SIDE_PHI)
    model.panLocked = false
  } else if (mode === 'follow') {
    model.setPhiLock(null)
    model.panLocked = true
  } else {
    model.setPhiLock(null)
    model.panLocked = false
  }
}

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

/**
 * Toàn bộ logic camera (không React): input → model Free/Orbit → camera; bay tự động; hai thang đo.
 *
 * Thang `galaxy`: điều khiển camera của canvas (đơn vị 100 ly).
 * Thang `system`: điều khiển một camera ảo theo AU quanh "neo" (thiên thể đang Focus, bám theo nó
 * khi nó chuyển động); camera canvas được đặt tại sao chủ + vị trí đó (thiên hà làm bầu trời nền),
 * còn cảnh hệ đọc `systemViewpoint` để vẽ với floating origin. Sao chủ: Mặt Trời hoặc sao tự tạo
 * (danh bạ hệ — `SystemDirectory`); vào hệ của sao chủ gần nhất, bay chéo giữa các hệ qua thiên hà.
 */
export class CameraController {
  readonly input = new InputController()
  private readonly camera: Camera
  /** Vị trí Mặt Trời (dự phòng khi chưa có danh bạ hệ). */
  private readonly sunOrigin: Vector3
  /** Vị trí sao chủ của hệ đang vào / vừa ra (đv cảnh thiên hà). */
  private readonly origin = new Vector3()
  private host = 'sun'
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
  private pendingGalaxy: GalaxyNext | null = null
  /** Bán kính Orbit đích mang sang sau khi đổi thang (giữ quán tính zoom). */
  private carriedRadius: number | null = null
  private freeNoticeShown = false
  /** Camera mặt đất (Trái Đất ở gần); `grounded` = đang cầm lái thay Orbit. */
  private readonly surface = new SurfaceCameraModel((lat, lon) =>
    this.surfaceBody ? this.surfaceBody.heightAt(lat, lon) : 0,
  )
  private surfaceBody: SurfaceBody | null = null
  private grounded = false
  /** Góc nhìn mặt đất cần tới ngay khi vào chế độ mặt đất (khôi phục / góc nhìn đã lưu). */
  private pendingSurface: { view: SurfaceView; seconds: number } | null = null
  /** Vừa ra khỏi hệ bằng zoom tay: Orbit thiên hà giữ nguyên chân trời đang nghiêng / lộn ngược. */
  private carryRoll = false
  /** Đang quay từ hướng nhìn lúc cất cánh sang hướng của chuyến bay. */
  private readonly takeoffFrom = new Quaternion()
  private takeoff = 1
  /** Chỉ số chặng Cinematic đang lái (-1 = không ở chế độ Cinematic). */
  private cinematicStopIndex = -1
  /** Thời gian đã trôi tại chặng Cinematic hiện tại (giây). */
  private cinematicDwell = 0
  /** Đang đứng trên mặt đất ngắm trời: chỗ đứng và những gì cần trả lại khi thoát. */
  private sky: {
    site: SkySite
    view: CameraView
    position: Vector3
    quaternion: Quaternion
  } | null = null
  private readonly skyCam = new SkyCameraModel()

  constructor(camera: Camera, bounds: GalaxyBounds, maxDistance: number, origin: Vector3) {
    this.camera = camera
    this.sunOrigin = origin
    this.origin.copy(origin)
    this.free = new FreeCameraModel(bounds, maxDistance)
    // minRadius nhỏ (0,4 ly) để zoom tới ngưỡng vào Hệ Mặt Trời và quay quanh một ngôi sao.
    this.orbit = new OrbitCameraModel({
      minRadius: SUN_APPROACH_UNITS * 0.8,
      maxDistance,
      maxTargetDistance: bounds.radius,
    })
    this.input.onClick = emitPointerClick
    this.input.onHover = emitPointerHover
    this.input.onMultiTap = emitPointerMultiTap
    this.input.mapKey = mapCameraKey
  }

  api(): CameraRigApi {
    return {
      setPose: (position, target = [0, 0, 0]) => {
        this.exitSky()
        if (this.scaleMode === 'system') this.exitSystem()
        this.flight = null
        this.cinematicStopIndex = -1
        this.cinematicDwell = 0
        this.camera.position.set(...position)
        this.camera.lookAt(_v.set(...target))
        this.orbitCenter.set(...target)
        this.activeMode = null
      },
      flyTo: (pose, seconds) => {
        this.exitSky()
        if (this.scaleMode === 'system') {
          // Ra khỏi hệ trước (bay ra xa sao chủ), rồi bay tiếp trong thiên hà.
          this.pendingGalaxy = { pose, seconds }
          this.startSystemFlight(this.host, SYSTEM_LEAVE_AU, 2)
          return
        }
        this.startGalaxyFlight(pose, seconds)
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
        this.exitSky()
        const host = getSystemDirectory()?.hostOf(id) ?? 'sun'
        this.goToHost(host, () => this.startBodyFlight(id, distanceAu))
      },
      scale: () => this.scaleMode,
      getView: () => this.sky?.view ?? this.getView(),
      setView: (view, seconds = 0) => {
        this.exitSky()
        this.setView(view, seconds)
      },
      enterSky: (site) => this.enterSky(site),
      exitSky: () => this.exitSky(),
      lookAtSky: (look) => {
        if (this.sky) this.skyCam.lookAt(look)
      },
      getSkyLook: () => (this.sky ? { ...this.skyCam.look, fov: this.skyCam.fov } : null),
      setSurfaceTilt: (tilt) => {
        if (this.grounded) this.surface.setTilt(tilt)
      },
      resetSurfaceNorth: () => {
        if (this.grounded) this.surface.resetNorth()
      },
    }
  }

  /** Vị trí sao chủ trong cảnh thiên hà. */
  private hostPosition(host: string, out: Vector3): boolean {
    const d = getSystemDirectory()
    if (d) return d.hostPosition(host, out)
    if (host !== 'sun') return false
    out.copy(this.sunOrigin)
    return true
  }

  /**
   * Tới hệ của `host` rồi làm `then` (bay tới thiên thể / góc nhìn) khi cảnh hệ đã sẵn sàng.
   * Cùng hệ → làm ngay; khác hệ → bay ra, băng qua thiên hà, vào hệ kia.
   */
  private goToHost(host: string, then: () => void, seconds?: number) {
    this.pendingGalaxy = null
    if (this.scaleMode === 'system' && this.host === host) {
      if (getSystemNavigator()?.hostId() === host) {
        this.pendingSystem = null
        then()
      } else this.pendingSystem = then
      return
    }
    this.pendingSystem = then
    if (this.scaleMode === 'system') {
      this.pendingGalaxy = { approach: host, seconds }
      this.startSystemFlight(this.host, SYSTEM_LEAVE_AU, 2)
      return
    }
    this.approachHost(host, seconds)
  }

  /** Bay từ thiên hà tới sát sao chủ (theo hướng hiện tại); tới ngưỡng thì vào hệ. */
  private approachHost(host: string, seconds?: number) {
    const center = new Vector3()
    if (!this.hostPosition(host, center)) {
      this.pendingSystem = null
      return
    }
    _dir.subVectors(this.camera.position, center)
    const dist = _dir.length()
    if (dist < 1e-9) _dir.set(0, 0.45, 0.89)
    _dir.normalize()
    const to: CameraPose = {
      position: _v.copy(center).addScaledVector(_dir, SUN_APPROACH_UNITS).toArray(),
      target: center.toArray(),
    }
    if (useAppStore.getState().cameraMode === 'free') useAppStore.getState().setCameraMode('orbit')
    this.startGalaxyFlight(to, seconds ?? this.flightTime(dist, SUN_APPROACH_UNITS))
    this.orbitCenter.copy(center)
  }

  private getView(): CameraView {
    if (this.scaleMode === 'system') {
      const f = this.sysFlight
      const host = this.host === 'sun' ? {} : { host: this.host }
      if (f && !this.pendingGalaxy) {
        return {
          scale: 'system',
          ...host,
          anchor: this.anchor,
          position: [...f.to.position],
          target: [...f.to.target],
          ...(this.pendingSurface && { surface: { ...this.pendingSurface.view } }),
        }
      }
      return {
        scale: 'system',
        ...host,
        anchor: this.anchor,
        position: _v.subVectors(this.sysCam.position, this.anchorPos).toArray(),
        target: this.grounded
          ? [0, 0, 0]
          : _w.subVectors(this.sysOrbit.target, this.anchorPos).toArray(),
        ...(this.grounded && { surface: this.surface.snapshot() }),
      }
    }
    const mode = useAppStore.getState().cameraMode
    const savedMode = mode === 'free' ? 'free' : 'orbit'
    const pose = this.flight ? this.flight.to : this.galaxyPose()
    return {
      scale: 'galaxy',
      mode: savedMode,
      position: [...pose.position],
      target: savedMode === 'orbit' && !this.flight ? this.orbitCenter.toArray() : [...pose.target],
    }
  }

  private setView(view: CameraView, seconds: number) {
    this.pendingSystem = null
    this.pendingGalaxy = null
    this.pendingSurface = null
    this.cinematicStopIndex = -1
    this.cinematicDwell = 0
    if (view.scale === 'galaxy') {
      useAppStore.getState().setCameraMode(view.mode)
      const pose: CameraPose = { position: view.position, target: view.target }
      if (this.scaleMode === 'system') {
        if (seconds > 0) {
          this.pendingGalaxy = { pose, seconds }
          this.startSystemFlight(this.host, SYSTEM_LEAVE_AU, Math.min(2, seconds))
          return
        }
        this.exitSystem()
        // Tới góc nhìn đã chọn: không mang quán tính zoom của hệ (sẽ kéo camera quay lại sao).
        this.carriedRadius = null
      }
      this.orbitCenter.set(...view.target)
      if (seconds > 0) {
        this.startGalaxyFlight(pose, seconds)
        return
      }
      this.flight = null
      this.activeMode = null
      applyPose(this.camera, pose)
      return
    }
    const go = () => {
      const anchorPos = new Vector3()
      const nav = getSystemNavigator()
      if (!nav?.bodyPosition(view.anchor, anchorPos)) return
      if (view.surface && nav.surface(view.anchor)) {
        this.goToSurface(view.anchor, anchorPos, view.surface, seconds)
        return
      }
      this.beginSystemFlight(
        view.anchor,
        anchorPos,
        { position: view.position, target: view.target },
        seconds,
      )
    }
    const host = view.host ?? 'sun'
    if (seconds > 0) {
      this.goToHost(host, go, Math.min(seconds, 3))
      return
    }
    if (this.scaleMode === 'system' && this.host === host) {
      this.goToHost(host, go)
      return
    }
    // Tức thì: đặt camera thiên hà sát sao chủ, vào hệ, rồi tới góc nhìn (khi cảnh hệ sẵn sàng).
    const center = new Vector3()
    if (!this.hostPosition(host, center)) return
    if (this.scaleMode === 'system') this.exitSystem()
    this.flight = null
    this.camera.position.copy(center).add(_v.set(0, 0.45, 0.89).multiplyScalar(SUN_APPROACH_UNITS))
    this.camera.lookAt(center)
    this.activeMode = null
    if (!getSystemNavigator()) return
    this.enterSystem(host)
    this.pendingSystem = go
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
      this.takeoff = 1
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

    if (this.sky) {
      this.updateSky(frame, dt, view, state.size)
      return
    }

    this.stepCinematic(frame, dt, store.settings.reducedMotion)

    if (this.scaleMode === 'system') {
      this.updateSystem(frame, dt, view)
      return
    }

    const f = this.flight
    if (f) {
      if (this.cinematicStopIndex === -1 && hasUserInput(frame)) {
        // Người dùng cầm lái giữa chừng: dừng tại chỗ, model nhận camera hiện tại.
        this.pendingSystem = null
        this.finishFlight()
      } else {
        applyPose(camera, f.step(dt))
        this.turnToFlight(camera, dt)
        if (f.done) this.finishFlight()
        this.checkEnterSystem()
        return
      }
    } else if (ui.phase === 'intro') {
      this.finishFlight()
    }

    if (frame.pressed.has('KeyC')) store.toggleCameraMode()

    const mode = useAppStore.getState().cameraMode
    const isFree = mode === 'free'
    if (mode !== this.activeMode) {
      if (isFree) {
        this.free.syncFrom(camera)
      } else {
        if (this.activeMode === null || this.activeMode === 'free') {
          this.orbit.syncFrom(camera, this.orbitCenter, this.carryRoll)
          if (this.carriedRadius !== null) this.orbit.setRadiusGoal(this.carriedRadius)
        }
        applyOrbitMode(this.orbit, mode)
      }
      this.carriedRadius = null
      this.carryRoll = false
      this.activeMode = mode
    }
    const model = isFree ? this.free : this.orbit
    model.update(frame, dt, view)
    model.applyTo(camera)
    this.checkEnterSystem()
  }

  /**
   * Đứng trên mặt đất nhìn trời. Mọi trạng thái khác (thang đo, quỹ đạo, mặt đất, chuyến bay) để
   * nguyên, chỉ ngừng cập nhật. Bầu trời chỉ phụ thuộc hướng nhìn; camera đặt tạm tại Mặt Trời.
   */
  private enterSky(site: SkySite) {
    const { camera } = this
    if (!this.sky) {
      this.sky = {
        site,
        view: this.getView(),
        position: camera.position.clone(),
        quaternion: camera.quaternion.clone(),
      }
    } else this.sky.site = site
    const aspect = camera instanceof PerspectiveCamera ? camera.aspect : 1
    this.skyCam.start(site.look, fovForAspect(aspect))
  }

  private exitSky() {
    const sky = this.sky
    if (!sky) return
    this.sky = null
    this.camera.position.copy(sky.position)
    this.camera.quaternion.copy(sky.quaternion)
    if (this.camera instanceof PerspectiveCamera) {
      this.setFov(this.camera, fovForAspect(this.camera.aspect))
    }
    useSkyStore.getState().leave()
  }

  private setFov(camera: PerspectiveCamera, fov: number) {
    if (camera.fov === fov) return
    camera.fov = fov
    camera.updateProjectionMatrix()
  }

  private updateSky(frame: FrameInput, dt: number, view: ViewInfo, size: RootState['size']) {
    const { camera, skyCam } = this
    skyCam.setBaseFov(fovForAspect(size.width / Math.max(1, size.height)))
    skyCam.update(frame, dt, view)
    this.sky!.site.frame(_frame)
    if (!this.hostPosition('sun', camera.position)) camera.position.copy(this.sunOrigin)
    camera.quaternion.copy(_frame).multiply(skyCam.quaternion)
    if (camera instanceof PerspectiveCamera) this.setFov(camera, skyCam.fov)
  }

  /** Huỷ chuyến bay / chuyển thang đang dở khi thoát Cinematic Mode, giữ camera tại chỗ. */
  private cancelCinematicFlight() {
    this.cinematicStopIndex = -1
    this.cinematicDwell = 0
    this.pendingSystem = null
    this.pendingGalaxy = null
    if (this.flight) this.finishFlight()
    if (this.sysFlight) this.finishSystemFlight()
  }

  /** Điều phối hành trình tự động Cinematic Mode: bay giữa chặng, trôi nhẹ khi dừng, thoát khi người dùng thao tác. */
  private stepCinematic(frame: FrameInput, dt: number, reducedMotion: boolean) {
    const mode = useAppStore.getState().cameraMode
    const cin = useCinematicStore.getState()
    if (mode !== 'cinematic' || !cin.active) {
      if (this.cinematicStopIndex !== -1) this.cancelCinematicFlight()
      if (cin.active && mode !== 'cinematic') cin.stop()
      return
    }

    if (hasCameraInterrupt(frame)) {
      this.cancelCinematicFlight()
      cin.stop()
      return
    }

    const stop = CINEMATIC_STOPS[cin.stopIndex] ?? CINEMATIC_STOPS[0]
    if (cin.stopIndex !== this.cinematicStopIndex) {
      this.cinematicStopIndex = cin.stopIndex
      this.cinematicDwell = 0
      this.pendingSystem = null
      this.pendingGalaxy = null
      const dest = stop.destination
      if (dest.kind === 'galaxy') {
        this.api().flyTo(dest.pose, reducedMotion ? 0 : dest.flightSeconds)
      } else {
        this.api().focusSystemBody(dest.bodyId, dest.distanceAu)
      }
      return
    }

    if (this.inTransit || cin.paused) return

    const drift = stop.driftSpeed * (reducedMotion ? 0.35 : 1) * dt
    if (this.scaleMode === 'system') this.sysOrbit.driftAzimuth(drift)
    else this.orbit.driftAzimuth(drift)

    this.cinematicDwell += dt
    if (this.cinematicDwell >= stop.dwellSeconds) {
      cin.nextStop()
    }
  }

  /** Đang giữa một chuyến bay, kể cả lúc đổi thang giữa các chặng. */
  private get inTransit(): boolean {
    return (
      this.flight !== null ||
      this.sysFlight !== null ||
      this.pendingSystem !== null ||
      this.pendingGalaxy !== null
    )
  }

  /** Camera đang tự bay (thêm cả đoạn hạ xuống mặt đất). */
  get flying(): boolean {
    if (this.sky) return false
    return this.inTransit || (this.grounded && this.surface.flying)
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

  /** Đủ gần một sao chủ (và không đang bay) → vào thang hệ của sao đó. */
  private checkEnterSystem() {
    if (this.flight || !getSystemNavigator()) return
    const d = getSystemDirectory()
    const host = d
      ? d.nearestHost(this.camera.position, SYSTEM_ENTER_UNITS)
      : this.camera.position.distanceTo(this.sunOrigin) < SYSTEM_ENTER_UNITS
        ? 'sun'
        : null
    if (host) this.enterSystem(host)
  }

  private enterSystem(host = 'sun') {
    this.setGrounded(false)
    const store = useAppStore.getState()
    if (!this.hostPosition(host, this.origin)) return
    const orbiting = this.activeMode === 'orbit' && this.orbitCenter.distanceTo(this.origin) < 1e-6
    this.sysCam.position.subVectors(this.camera.position, this.origin).divideScalar(UNITS_PER_AU)
    this.sysCam.quaternion.copy(this.camera.quaternion)
    this.host = host
    this.anchor = host
    this.anchorRadius = 0
    this.anchorPos.set(0, 0, 0)
    // Zoom tay vào hệ: giữ chân trời như đang xoay; vừa bay tới thì về thẳng.
    const steering = this.activeMode !== null && this.activeMode !== 'free'
    this.sysOrbit.syncFrom(this.sysCam, this.anchorPos, steering)
    if (orbiting) this.sysOrbit.setRadiusGoal(this.orbit.radiusGoal / UNITS_PER_AU)
    this.sysFlight = null
    this.scaleMode = 'system'
    this.writeViewpoint()
    systemViewpoint.active = true
    systemViewpoint.host = host
    if (store.cameraMode === 'free') store.setCameraMode('orbit')
    applyOrbitMode(this.sysOrbit, useAppStore.getState().cameraMode)
    store.setViewMode('solar-system')
    store.setSystemHost(host)
  }

  private exitSystem() {
    this.setGrounded(false)
    this.pendingSurface = null
    this.camera.position.copy(this.sysCam.position).multiplyScalar(UNITS_PER_AU).add(this.origin)
    this.camera.quaternion.copy(this.sysCam.quaternion)
    this.orbitCenter.copy(this.origin)
    const next = this.pendingGalaxy
    // Rời hệ bằng cách zoom tay: giữ quán tính zoom. Rời để bay tới nơi khác: không.
    this.carriedRadius =
      this.anchor === this.host && !next ? this.sysOrbit.radiusGoal * UNITS_PER_AU : null
    this.activeMode = null
    this.carryRoll = !next && !this.sysFlight
    this.sysFlight = null
    this.scaleMode = 'galaxy'
    systemViewpoint.active = false
    useAppStore.getState().setViewMode('galaxy')
    this.pendingGalaxy = null
    if (next && 'approach' in next) this.approachHost(next.approach, next.seconds)
    else if (next) {
      this.startGalaxyFlight(next.pose, next.seconds)
      this.orbitCenter.set(...next.pose.target)
    }
  }

  private updateSystem(frame: FrameInput, dt: number, view: ViewInfo) {
    const nav = getSystemNavigator()
    // Sao chủ bị xoá → ra thiên hà.
    if (!nav || !this.hostPosition(this.host, _v)) {
      this.pendingSystem = null
      this.exitSystem()
      return
    }
    this.origin.copy(_v)
    // Cảnh hệ dựng lại cho sao chủ mới ở frame sau: chờ một frame.
    if (nav.hostId() !== this.host) {
      this.writeViewpoint()
      return
    }
    // Bám theo neo: neo dịch chuyển bao nhiêu, camera và điểm nhìn dịch bấy nhiêu.
    // Ở chế độ Follow: xoay thêm góc phương vị theo chuyển động quỹ đạo quanh sao chủ để giữ pha sáng.
    if (nav.bodyPosition(this.anchor, _v)) {
      const prevX = this.anchorPos.x
      const prevZ = this.anchorPos.z
      _w.subVectors(_v, this.anchorPos)
      this.anchorPos.copy(_v)
      this.sysOrbit.translate(_w)
      if (!this.sysFlight) {
        this.sysCam.position.add(_w)
        if (useAppStore.getState().cameraMode === 'follow' && this.anchor !== this.host) {
          const prevR2 = prevX * prevX + prevZ * prevZ
          const currR2 = _v.x * _v.x + _v.z * _v.z
          if (prevR2 > 1e-12 && currR2 > 1e-12) {
            this.sysOrbit.rotateAzimuth(
              wrapAngle(Math.atan2(_v.x, _v.z) - Math.atan2(prevX, prevZ)),
            )
          }
        }
      }
    }
    const anchorRadius = nav.bodyRadius(this.anchor)
    if (this.anchor !== this.host && this.anchorRadius > 0 && anchorRadius !== this.anchorRadius) {
      // Giữ kích thước biểu kiến của thiên thể khi chuyển phóng đại ↔ thật.
      const k = anchorRadius / this.anchorRadius
      this.sysOrbit.scaleRadius(k)
      if (this.sysFlight)
        this.sysFlight.to.position = this.sysFlight.to.position.map(
          (v) => v * k,
        ) as CameraPose['position']
    }
    this.anchorRadius = anchorRadius
    // Thiên thể có bề mặt: xuống tới sát đất (camera mặt đất tiếp quản trước khi chạm giới hạn này).
    const mode = useAppStore.getState().cameraMode
    this.surfaceBody = mode === 'orbit' || mode === 'follow' ? nav.surface(this.anchor) : null
    this.sysLimits.minRadius = Math.max(anchorRadius * (this.surfaceBody ? 1.0002 : 1.08), 1e-9)

    const f = this.sysFlight
    if (f) {
      if (this.cinematicStopIndex === -1 && hasUserInput(frame)) {
        this.pendingSystem = null
        this.pendingGalaxy = null
        this.pendingSurface = null
        this.finishSystemFlight()
      } else {
        applyPose(this.sysCam, f.step(dt), this.anchorPos)
        this.turnToFlight(this.sysCam, dt)
        if (f.done) this.finishSystemFlight()
      }
    }
    if (!this.sysFlight) {
      const store = useAppStore.getState()
      if (frame.pressed.has('KeyC') || store.cameraMode === 'free') {
        store.setCameraMode('orbit')
        if (!this.freeNoticeShown) {
          useUiStore
            .getState()
            .notify(
              t(
                'Trong hệ sao không hỗ trợ chế độ bay tự do (Free); dùng Orbit, Follow, Top hoặc Side.',
                'Free flight is not available inside a star system; use Orbit, Follow, Top or Side.',
              ),
              'free',
            )
          this.freeNoticeShown = true
        }
      }
      applyOrbitMode(this.sysOrbit, useAppStore.getState().cameraMode)
      if (!f && !this.updateSurface(frame, dt, view, anchorRadius)) {
        this.sysOrbit.update(frame, dt, view)
        this.sysOrbit.applyTo(this.sysCam)
      }
      if (this.pendingSystem && !this.pendingGalaxy) {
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

  /**
   * Camera mặt đất quanh neo: vào khi đủ gần, trả lại Orbit khi lên cao hoặc đổi chế độ. Trả về true
   * nếu đã lái camera frame này. Mọi tính toán trong hệ gắn với thiên thể, bán kính = 1.
   */
  private updateSurface(frame: FrameInput, dt: number, view: ViewInfo, radius: number): boolean {
    const body = this.surfaceBody
    const cinematic = this.cinematicStopIndex !== -1
    if (!body || cinematic) {
      this.leaveSurface(radius)
      return false
    }
    body.frame(_frame)
    if (!this.grounded) {
      _v.subVectors(this.sysCam.position, this.anchorPos).divideScalar(radius)
      if (_v.length() > SURFACE_ENTER) return false
      _look.copy(_frame).invert()
      this.surface.syncFrom(
        _v.applyQuaternion(_look),
        _look.multiply(this.sysCam.quaternion).normalize(),
      )
      // Giữ quán tính zoom đang có của Orbit.
      const orbitGoal = this.sysOrbit.radiusGoal / this.sysOrbit.radius
      if (orbitGoal < 1) this.surface.setRangeGoal(this.sysOrbit.radiusGoal / radius - 1)
      this.setGrounded(true)
    }
    if (this.pendingSurface) {
      this.surface.goTo(this.pendingSurface.view, this.pendingSurface.seconds)
      this.pendingSurface = null
    }
    this.surface.update(frame, dt, view)
    this.sysCam.position
      .copy(this.surface.position)
      .applyQuaternion(_frame)
      .multiplyScalar(radius)
      .add(this.anchorPos)
    this.sysCam.quaternion.copy(_frame).multiply(this.surface.quaternion)
    useSurfaceStore.getState().report(this.surface.now, this.surface.position.length() - 1)
    if (!this.surface.flying && this.surface.position.length() > SURFACE_EXIT) {
      this.leaveSurface(radius)
    }
    return true
  }

  /** Orbit nhận lại camera đúng chỗ đang đứng, giữ quán tính zoom. */
  private leaveSurface(radius: number) {
    if (!this.grounded) return
    const actual = this.sysCam.position.distanceTo(this.anchorPos)
    this.sysOrbit.syncFrom(this.sysCam, this.anchorPos)
    this.sysOrbit.radius = actual
    this.sysOrbit.setRadiusGoal(Math.max(actual, (1 + this.surface.goal.range) * radius))
    this.setGrounded(false)
  }

  private setGrounded(on: boolean) {
    this.grounded = on
    useSurfaceStore.getState().setGrounded(on)
  }

  /** Tới một góc nhìn mặt đất: đang ở mặt đất thì đi thẳng, không thì bay tới phía trên rồi hạ xuống. */
  private goToSurface(anchor: string, anchorPos: Vector3, view: SurfaceView, seconds: number) {
    const nav = getSystemNavigator()!
    if (useAppStore.getState().cameraMode !== 'follow') {
      useAppStore.getState().setCameraMode('orbit')
    }
    if (this.grounded && this.anchor === anchor && !this.sysFlight) {
      this.surface.goTo(view, seconds)
      return
    }
    const lat = (view.lat * Math.PI) / 180
    const lon = (view.lon * Math.PI) / 180
    nav.surface(anchor)!.frame(_frame)
    _dir
      .set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon))
      .applyQuaternion(_frame)
      .multiplyScalar(nav.bodyRadius(anchor) * DESCENT_START)
    this.beginSystemFlight(
      anchor,
      anchorPos,
      { position: _dir.toArray(), target: [0, 0, 0] },
      seconds,
    )
    this.pendingSurface = { view: { ...view }, seconds: seconds > 0 ? 3 : 0 }
  }

  /** Bay tới thiên thể, nhìn từ phía camera hơi lệch về phía sao chủ (thấy mặt được chiếu sáng). */
  private startBodyFlight(id: string, distanceAu?: number) {
    const nav = getSystemNavigator()
    if (!nav || !nav.bodyPosition(id, _v)) return
    const body = _v.clone()
    _dir.subVectors(this.sysCam.position, body)
    if (_dir.lengthSq() < 1e-20) _dir.set(0, 0.45, 0.89)
    _dir.normalize()
    if (id !== this.host && body.lengthSq() > 0) {
      // Nghiêng mạnh về phía Mặt Trời → thấy mặt ngày (pha khuyết lồi), hơi lệch để có bóng.
      _dir.addScaledVector(_w.copy(body).negate().normalize(), 2.2).normalize()
    }
    const d = distanceAu ?? nav.focusDistance(id)
    this.beginSystemFlight(id, body, {
      position: _dir.multiplyScalar(d).toArray(),
      target: [0, 0, 0],
    })
  }

  /** Bay ra xa sao chủ theo hướng hiện tại (rời hệ). */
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
    this.pendingSurface = null
    this.leaveSurface(this.anchorRadius)
    const from: CameraPose = {
      position: _v.subVectors(this.sysCam.position, anchorPos).toArray(),
      target: _w.subVectors(this.sysOrbit.target, anchorPos).toArray(),
    }
    const startDistance = Math.hypot(...from.position)
    this.anchor = anchor
    this.anchorRadius = 0
    this.anchorPos.copy(anchorPos)
    const distance = Math.hypot(...to.position.map((v, k) => v - to.target[k]))
    const time = seconds ?? this.flightTime(startDistance, distance)
    this.sysFlight = new CameraFlight(from, to, time)
    this.prepareTurn(this.sysCam, from, time)
  }

  /** Bay trong thiên hà từ chỗ đang đứng tới tư thế `to`. */
  private startGalaxyFlight(to: CameraPose, seconds: number) {
    const from = this.galaxyPose()
    this.flight = new CameraFlight(from, to, seconds)
    this.prepareTurn(this.camera, from, seconds)
  }

  /** Hướng đang nhìn khác hướng đầu chuyến bay thì ghi lại để quay dần sang (bay tức thì: thôi). */
  private prepareTurn(camera: Camera, from: CameraPose, seconds: number) {
    _look.setFromRotationMatrix(
      _m.lookAt(_eye.set(...from.position), _at.set(...from.target), WORLD_UP),
    )
    this.takeoffFrom.copy(camera.quaternion)
    this.takeoff = seconds > 0 && _look.angleTo(camera.quaternion) > TAKEOFF_MIN_ANGLE ? 0 : 1
  }

  /** Sau khi đặt camera theo chuyến bay: pha trộn từ hướng nhìn lúc cất cánh. */
  private turnToFlight(camera: Camera, dt: number) {
    if (this.takeoff >= 1) return
    this.takeoff = Math.min(1, this.takeoff + dt / TAKEOFF_TURN_SECONDS)
    const s = this.takeoff * this.takeoff * (3 - 2 * this.takeoff)
    _look.copy(camera.quaternion)
    camera.quaternion.copy(this.takeoffFrom).slerp(_look, s)
  }

  private writeViewpoint() {
    systemViewpoint.position.copy(this.sysCam.position)
    systemViewpoint.quaternion.copy(this.sysCam.quaternion)
    // Camera thiên hà đứng tại sao chủ + vị trí camera hệ (thiên hà làm bầu trời nền).
    this.camera.position.copy(this.sysCam.position).multiplyScalar(UNITS_PER_AU).add(this.origin)
    this.camera.quaternion.copy(this.sysCam.quaternion)
  }
}
