import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  PlaneGeometry,
  Sphere,
  Vector3,
} from 'three'
import type { SpriteField } from '../generation/sprites'
import { getCloudAtlas } from '../materials/cloudAtlas'
import { createSpriteMaterial, updateSpriteUniforms } from '../materials/createSpriteMaterial'

interface SpriteLayerProps {
  field: SpriteField
  additive: boolean
  opacity: number
  /** Bán kính pixel tối đa trước khi mờ (theo chiều cao viewport). */
  maxPxFraction?: number
  minPx?: number
  boundsRadius: number
  renderOrder?: number
  coreRadius?: number
  flattenY?: number
  edgeOnAlpha?: number
}

/** Một lớp sprite instanced (bụi hoặc tinh vân) = một draw call. */
export function SpriteLayer({
  field,
  additive,
  opacity,
  maxPxFraction = 0.12,
  minPx = 1.5,
  boundsRadius,
  renderOrder = 0,
  coreRadius = 0,
  flattenY = 1,
  edgeOnAlpha = 1,
}: SpriteLayerProps) {
  const geometry = useMemo(() => {
    const quad = new PlaneGeometry(2, 2)
    const g = new InstancedBufferGeometry()
    g.index = quad.index
    g.setAttribute('position', quad.getAttribute('position'))
    g.setAttribute('uv', quad.getAttribute('uv'))
    g.setAttribute('iOffset', new InstancedBufferAttribute(field.offsets, 3))
    g.setAttribute('iColor', new InstancedBufferAttribute(field.colors, 3))
    g.setAttribute('iScale', new InstancedBufferAttribute(field.scales, 1))
    g.setAttribute('iAlpha', new InstancedBufferAttribute(field.alphas, 1))
    g.setAttribute('iRotation', new InstancedBufferAttribute(field.rotations, 1))
    g.setAttribute('iCell', new InstancedBufferAttribute(field.cells, 1))
    g.instanceCount = field.count
    g.boundingSphere = new Sphere(new Vector3(), boundsRadius)
    quad.dispose()
    return g
  }, [field, boundsRadius])

  const material = useMemo(
    () =>
      createSpriteMaterial({
        atlas: getCloudAtlas(),
        additive,
        opacity,
        maxPx: 1,
        minPx,
        coreRadius,
        flattenY,
        edgeOnAlpha,
      }),
    [additive, opacity, minPx, coreRadius, flattenY, edgeOnAlpha],
  )

  useFrame((state) => updateSpriteUniforms(material.uniforms, state, maxPxFraction, minPx))

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  return (
    <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={renderOrder} />
  )
}
