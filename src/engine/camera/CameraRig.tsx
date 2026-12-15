import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { PerspectiveCamera, Vector3 } from 'three'
import type { GalaxyBounds } from './cameraConfig'
import { FreeCameraModel, type ViewInfo } from './FreeCameraModel'
import { InputController } from './InputController'
import { registerCameraRig } from './rigApi'

/** dt tối đa mỗi frame: tab bị treo/giật không làm camera nhảy xa. */
const MAX_DT = 0.1

interface CameraRigProps {
  bounds: GalaxyBounds
}

/** Nối input DOM với model camera và ghi kết quả vào camera của R3F mỗi frame. */
export function CameraRig({ bounds }: CameraRigProps) {
  const camera = useThree((s) => s.camera)
  const domElement = useThree((s) => s.gl.domElement)
  const input = useMemo(() => new InputController(), [])
  const free = useMemo(() => new FreeCameraModel(bounds), [bounds])

  useEffect(() => {
    input.attach(domElement)
    return () => input.detach()
  }, [input, domElement])

  useEffect(() => {
    free.syncFrom(camera)
    registerCameraRig({
      setPose: (position, target = [0, 0, 0]) => {
        camera.position.set(...position)
        camera.lookAt(new Vector3(...target))
        free.syncFrom(camera)
      },
    })
    return () => registerCameraRig(null)
  }, [camera, free])

  useFrame((state, delta) => {
    const dt = Math.min(delta, MAX_DT)
    const view: ViewInfo = {
      fovRad: ((camera instanceof PerspectiveCamera ? camera.fov : 60) * Math.PI) / 180,
      heightPx: state.size.height,
    }
    free.update(input.consume(), dt, view)
    free.applyTo(camera)
  })

  return null
}
