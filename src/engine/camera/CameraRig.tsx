import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { PerspectiveCamera, Vector3, type Camera } from 'three'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CameraMode } from '@/types/app'
import { REDUCED_MOTION_RESPONSIVENESS, type GalaxyBounds } from './cameraConfig'
import { CameraFlight } from './cameraFlight'
import { OVERVIEW_POSE, splashPose, type CameraPose } from './cinematicPoses'
import { FreeCameraModel, type ViewInfo } from './FreeCameraModel'
import { InputController, type FrameInput } from './InputController'
import { OrbitCameraModel } from './OrbitCameraModel'
import { emitPointerClick, emitPointerHover } from './pointerBus'
import { registerCameraRig } from './rigApi'

/** dt tối đa mỗi frame: tab bị treo/giật không làm camera nhảy xa. */
const MAX_DT = 0.1
const _target = new Vector3()

/** Thời gian bay vào sau màn hình chào (giây). */
const INTRO_SECONDS = 4.5

function applyPose(camera: Camera, pose: CameraPose) {
  camera.position.set(...pose.position)
  camera.lookAt(_target.set(...pose.target))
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

interface CameraRigProps {
  bounds: GalaxyBounds
  /** Khoảng cách tối đa từ camera tới tâm thiên hà. */
  maxDistance: number
}

/**
 * Nối input DOM với hai model camera (Free / Orbit) và ghi kết quả vào camera R3F mỗi frame.
 * Chế độ lấy từ store; khi đổi chế độ, model mới nhận trạng thái camera hiện tại (không giật).
 *
 * Ngoài ra điều khiển camera tự động: trôi chậm sau màn hình chào, bay vào (phase "intro"),
 * và các chuyến bay `flyTo`. Khi chuyến bay kết thúc, model đồng bộ lại từ camera.
 */
export function CameraRig({ bounds, maxDistance }: CameraRigProps) {
  const camera = useThree((s) => s.camera)
  const domElement = useThree((s) => s.gl.domElement)
  const input = useMemo(() => {
    const c = new InputController()
    c.onClick = emitPointerClick
    c.onHover = emitPointerHover
    return c
  }, [])
  const free = useMemo(() => new FreeCameraModel(bounds, maxDistance), [bounds, maxDistance])
  const orbit = useMemo(
    () =>
      new OrbitCameraModel({
        // Đủ nhỏ để quay quanh một ngôi sao sau khi Focus (0,02 đv = 2 năm ánh sáng).
        minRadius: 0.02,
        maxDistance,
        maxTargetDistance: bounds.radius,
      }),
    [bounds, maxDistance],
  )
  const activeMode = useRef<CameraMode | null>(null)
  /** Thời gian đã trôi trên màn hình chào (camera nền). */
  const splashTime = useRef(0)
  const flight = useRef<CameraFlight | null>(null)
  /** Điểm nhìn khi đồng bộ Orbit (đích của chuyến bay gần nhất). */
  const orbitCenter = useRef(new Vector3())
  const lastPhase = useRef(useUiStore.getState().phase)
  const finishFlightRef = useRef<() => void>(() => {})

  useEffect(() => {
    input.attach(domElement)
    return () => input.detach()
  }, [input, domElement])

  useEffect(() => {
    /** Kết thúc chuyến bay: model nhận lại camera, phase intro chuyển sang explore. */
    const finishFlight = () => {
      flight.current = null
      activeMode.current = null
      const ui = useUiStore.getState()
      if (ui.phase === 'intro') ui.setPhase('explore')
    }
    registerCameraRig({
      setPose: (position, target = [0, 0, 0]) => {
        flight.current = null
        camera.position.set(...position)
        camera.lookAt(new Vector3(...target))
        orbitCenter.current.set(...target)
        // Đồng bộ lại model đang chạy ở frame kế tiếp.
        activeMode.current = null
      },
      flyTo: (pose, seconds) => {
        const from: CameraPose = {
          position: camera.position.toArray(),
          target: currentTarget(camera, orbitCenter.current),
        }
        flight.current = new CameraFlight(from, pose, seconds)
        orbitCenter.current.set(...pose.target)
      },
      skipFlight: () => {
        const f = flight.current
        if (f) applyPose(camera, f.to)
        finishFlight()
      },
      getPose: () => ({
        position: camera.position.toArray(),
        target: currentTarget(camera, orbitCenter.current),
      }),
    })
    finishFlightRef.current = finishFlight
    return () => registerCameraRig(null)
  }, [camera])

  useFrame((state, delta) => {
    const dt = Math.min(delta, MAX_DT)
    const frame = input.consume()
    const ui = useUiStore.getState()
    const store = useAppStore.getState()

    if (ui.phase === 'splash') {
      // Màn hình chào: bỏ qua input, camera tự trôi. Model sẽ đồng bộ lại khi người dùng vào.
      splashTime.current += dt
      applyPose(camera, splashPose(splashTime.current))
      activeMode.current = null
      lastPhase.current = ui.phase
      return
    }
    if (lastPhase.current === 'splash' && ui.phase === 'intro') {
      // Bay từ camera nền vào góc nhìn tổng thể; giảm chuyển động → tới ngay.
      const from = splashPose(splashTime.current)
      orbitCenter.current.set(...OVERVIEW_POSE.target)
      flight.current = new CameraFlight(
        from,
        OVERVIEW_POSE,
        store.settings.reducedMotion ? 0 : INTRO_SECONDS,
      )
    }
    lastPhase.current = ui.phase

    const f = flight.current
    if (f) {
      if (hasUserInput(frame)) {
        // Người dùng cầm lái giữa chừng: dừng tại chỗ, model nhận camera hiện tại.
        finishFlightRef.current()
      } else {
        applyPose(camera, f.step(dt))
        if (f.done) finishFlightRef.current()
        return
      }
    } else if (ui.phase === 'intro') {
      finishFlightRef.current()
    }

    if (frame.pressed.has('KeyC')) store.toggleCameraMode()

    const mode = useAppStore.getState().cameraMode
    if (mode !== activeMode.current) {
      if (mode === 'orbit') orbit.syncFrom(camera, orbitCenter.current)
      else free.syncFrom(camera)
      activeMode.current = mode
    }

    const view: ViewInfo = {
      fovRad: ((camera instanceof PerspectiveCamera ? camera.fov : 60) * Math.PI) / 180,
      heightPx: state.size.height,
      responsiveness: store.settings.reducedMotion ? REDUCED_MOTION_RESPONSIVENESS : 1,
    }
    const model = mode === 'orbit' ? orbit : free
    model.update(frame, dt, view)
    model.applyTo(camera)
  })

  return null
}

const _dir = new Vector3()

/** Điểm nhìn hiện tại: chiếu `center` lên tia nhìn của camera (ước lượng cho Free). */
function currentTarget(camera: Camera, center: Vector3): CameraPose['target'] {
  camera.getWorldDirection(_dir)
  const d = Math.max(1, _target.copy(center).sub(camera.position).dot(_dir))
  return _target.copy(camera.position).addScaledVector(_dir, d).toArray()
}
