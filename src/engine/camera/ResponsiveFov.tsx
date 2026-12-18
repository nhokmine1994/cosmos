import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { PerspectiveCamera } from 'three'
import { fovForAspect } from './fov'

/** Cập nhật FOV camera chính theo kích thước canvas (xem `fovForAspect`). */
export function ResponsiveFov() {
  const get = useThree((s) => s.get)
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  useEffect(() => {
    const camera = get().camera
    if (!(camera instanceof PerspectiveCamera)) return
    const fov = fovForAspect(width / Math.max(1, height))
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }, [get, width, height])
  return null
}
