import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Mesh, Vector3 } from 'three'
import { updateCameraUniforms } from '../materials/cameraUniforms'
import { createCoreMaterial } from '../materials/createCoreMaterial'

interface GalaxyCoreProps {
  /** Bán kính bulge (đơn vị cảnh). */
  bulgeRadius: number
  flatten: number
}

/** Lõi thiên hà phát sáng (một mesh, tích phân thể tích giải tích trong shader). */
export function GalaxyCore({ bulgeRadius, flatten }: GalaxyCoreProps) {
  const mesh = useRef<Mesh>(null)
  const sigmaOuter = bulgeRadius * 0.55
  const material = useMemo(
    () =>
      createCoreMaterial({
        flatten,
        sigmaInner: bulgeRadius * 0.12,
        sigmaOuter,
        weightInner: 3.0,
        weightOuter: 1.1,
      }),
    [bulgeRadius, flatten, sigmaOuter],
  )
  useEffect(() => () => material.dispose(), [material])

  useFrame((state) => {
    updateCameraUniforms(material.uniforms, state)
    if (!mesh.current) return
    const local = material.uniforms.uCameraLocal.value as Vector3
    mesh.current.worldToLocal(local.copy(state.camera.position))
  })

  // Khối cầu đủ lớn (≈4σ) để phần Gauss bị cắt không thấy được.
  const r = sigmaOuter * 4
  return (
    <mesh ref={mesh} material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[r, 32, 16]} />
    </mesh>
  )
}
