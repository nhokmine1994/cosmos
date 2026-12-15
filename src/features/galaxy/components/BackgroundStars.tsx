import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { BufferAttribute, BufferGeometry } from 'three'
import { generateBackground } from '../generation'
import { createBackgroundMaterial } from '../materials/createBackgroundMaterial'

/** Bầu trời sao xa (lớp Points thứ hai), vẽ đầu tiên, luôn ở vô cực. */
export function BackgroundStars({ count = 14_000 }: { count?: number }) {
  const geometry = useMemo(() => {
    const f = generateBackground(count)
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(f.directions, 3))
    g.setAttribute('color', new BufferAttribute(f.colors, 3))
    g.setAttribute('aSize', new BufferAttribute(f.sizes, 1))
    return g
  }, [count])
  const material = useMemo(() => createBackgroundMaterial(0.9), [])

  useFrame(({ gl }) => setPixelRatio(material.uniforms, gl.getPixelRatio()))

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={-10} />
}

function setPixelRatio(uniforms: ShaderMaterialUniforms, dpr: number) {
  uniforms.uPixelRatio.value = dpr
}
type ShaderMaterialUniforms = ReturnType<typeof createBackgroundMaterial>['uniforms']
