import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Vector3, type Vector3Tuple } from 'three'
import type { GalaxyBounds } from './cameraConfig'
import { CameraController } from './CameraController'
import { emitFlightFrame } from './flightBus'
import { registerCameraRig } from './rigApi'

interface CameraRigProps {
  bounds: GalaxyBounds
  /** Khoảng cách tối đa từ camera tới tâm thiên hà. */
  maxDistance: number
  /** Vị trí Mặt Trời trong cảnh thiên hà: gốc của thang Hệ Mặt Trời. */
  systemOrigin: Vector3Tuple
}

/**
 * Nối CameraController (logic thuần) với R3F: gắn input vào canvas, đăng ký API, chạy mỗi frame.
 * Chế độ Free / Orbit lấy từ store; xem CameraController cho bay tự động và hai thang đo.
 */
export function CameraRig({ bounds, maxDistance, systemOrigin }: CameraRigProps) {
  const camera = useThree((s) => s.camera)
  const domElement = useThree((s) => s.gl.domElement)
  const [ox, oy, oz] = systemOrigin
  const controller = useMemo(
    () => new CameraController(camera, bounds, maxDistance, new Vector3(ox, oy, oz)),
    [camera, bounds, maxDistance, ox, oy, oz],
  )

  useEffect(() => {
    controller.input.attach(domElement)
    return () => controller.input.detach()
  }, [controller, domElement])

  useEffect(() => {
    registerCameraRig(controller.api())
    return () => registerCameraRig(null)
  }, [controller])

  useFrame((state, delta) => {
    controller.update(state, delta)
    emitFlightFrame(controller.flying)
  })

  return null
}
