import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { BufferAttribute, BufferGeometry, Sphere, Vector3, type ShaderMaterial } from 'three'
import { useRenderQuality } from '@/engine/quality'
import type { StarField } from '../generation'
import { updateCameraUniforms } from '../materials/cameraUniforms'
import { createStarMaterial } from '../materials/createStarMaterial'
import { packStarAttributes } from '../materials/packStarAttributes'

const MIN_PX = 1.4
const MAX_PX = 22
const BRIGHTNESS = 0.75

interface GalaxyStarsProps {
  field: StarField
  radius: number
  /** Số sao vẽ khi chất lượng hạ xuống 'reduced'. */
  minCount: number
}

/** Toàn bộ sao của thiên hà trong MỘT draw call (THREE.Points + shader). */
export function GalaxyStars({ field, radius, minCount }: GalaxyStarsProps) {
  const detail = useRenderQuality((s) => s.step.detail)
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(field.positions, 3))
    // Màu + kích thước nén chung 4 byte/sao (Uint8 chuẩn hoá).
    g.setAttribute('aColorSize', new BufferAttribute(packStarAttributes(field), 4, true))
    // Bounding sphere cố định, không phải duyệt 250k đỉnh.
    g.boundingSphere = new Sphere(new Vector3(), radius * 1.3)
    return g
  }, [field, radius])

  const material = useMemo(
    () =>
      createStarMaterial({
        baseSize: 1.1,
        minSize: MIN_PX,
        maxSize: MAX_PX,
        brightness: BRIGHTNESS,
      }),
    [],
  )
  // Mỗi đoạn đầu của mảng sao là một mẫu đều của cả thiên hà (xem generateStars) → cắt bằng drawRange.
  const drawCount = detail === 'reduced' ? Math.min(minCount, field.count) : field.count
  useEffect(
    () => applyStarBudget(geometry, material, drawCount, field.count),
    [geometry, material, drawCount, field.count],
  )

  useFrame((state) => updateCameraUniforms(material.uniforms, state, MIN_PX, MAX_PX))

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  return <points geometry={geometry} material={material} frustumCulled={false} />
}

/** Vẽ `drawCount` sao đầu tiên; bù độ sáng để mặt độ sáng của đĩa không tối đi khi vẽ ít sao hơn. */
function applyStarBudget(
  geometry: BufferGeometry,
  material: ShaderMaterial,
  drawCount: number,
  total: number,
) {
  geometry.setDrawRange(0, drawCount)
  material.uniforms.uBrightness.value = BRIGHTNESS * (total / drawCount)
}
