import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { PerspectiveCamera, Vector3, type Camera } from 'three'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CameraMode } from '@/types/app'
import { REDUCED_MOTION_RESPONSIVENESS, type GalaxyBounds } from './cameraConfig'
import { splashPose, type CameraPose } from './cinematicPoses'
import { FreeCameraModel, type ViewInfo } from './FreeCameraModel'
import { InputController } from './InputController'
import { OrbitCameraModel } from './OrbitCameraModel'
import { registerCameraRig } from './rigApi'

/** dt tối đa mỗi frame: tab bị treo/giật không làm camera nhảy xa. */
const MAX_DT = 0.1
const CENTER = new Vector3(0, 0, 0)
const _target = new Vector3()

function applyPose(camera: Camera, pose: CameraPose) {
  camera.position.set(...pose.position)
  camera.lookAt(_target.set(...pose.target))
}

interface CameraRigProps {
  bounds: GalaxyBounds
  /** Khoảng cách tối đa từ camera tới tâm thiên hà. */
  maxDistance: number
}

/**
 * Nối input DOM với hai model camera (Free / Orbit) và ghi kết quả vào camera R3F mỗi frame.
 * Chế độ lấy từ store; khi đổi chế độ, model mới nhận trạng thái camera hiện tại (không giật).
 */
export function CameraRig({ bounds, maxDistance }: CameraRigProps) {
  const camera = useThree((s) => s.camera)
  const domElement = useThree((s) => s.gl.domElement)
  const input = useMemo(() => new InputController(), [])
  const free = useMemo(() => new FreeCameraModel(bounds, maxDistance), [bounds, maxDistance])
  const orbit = useMemo(
    () =>
      new OrbitCameraModel({
        minRadius: 2,
        maxDistance,
        maxTargetDistance: bounds.radius,
      }),
    [bounds, maxDistance],
  )
  const activeMode = useRef<CameraMode | null>(null)
  /** Thời gian đã trôi trên màn hình chào (camera nền). */
  const splashTime = useRef(0)

  useEffect(() => {
    input.attach(domElement)
    return () => input.detach()
  }, [input, domElement])

  useEffect(() => {
    registerCameraRig({
      setPose: (position, target = [0, 0, 0]) => {
        camera.position.set(...position)
        camera.lookAt(new Vector3(...target))
        // Đồng bộ lại model đang chạy ở frame kế tiếp.
        activeMode.current = null
      },
    })
    return () => registerCameraRig(null)
  }, [camera])

  useFrame((state, delta) => {
    const dt = Math.min(delta, MAX_DT)
    const frame = input.consume()
    if (useUiStore.getState().phase === 'splash') {
      // Màn hình chào: bỏ qua input, camera tự trôi. Model sẽ đồng bộ lại khi người dùng vào.
      splashTime.current += dt
      applyPose(camera, splashPose(splashTime.current))
      activeMode.current = null
      return
    }
    const store = useAppStore.getState()
    if (frame.pressed.has('KeyC')) store.toggleCameraMode()

    const mode = useAppStore.getState().cameraMode
    if (mode !== activeMode.current) {
      if (mode === 'orbit') orbit.syncFrom(camera, CENTER)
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
