import { useEffect, useMemo } from 'react'
import { BufferAttribute, BufferGeometry, LineBasicMaterial } from 'three'

/** Lưới cực trên mặt phẳng đĩa: vòng mỗi `ringStep` đv, tia mỗi 30°. */
function buildGrid(radius: number, ringStep: number): Float32Array {
  const pts: number[] = []
  const SEG = 128
  for (let r = ringStep; r <= radius + 1e-6; r += ringStep) {
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * Math.PI * 2
      const a1 = ((i + 1) / SEG) * Math.PI * 2
      pts.push(r * Math.cos(a0), 0, r * Math.sin(a0), r * Math.cos(a1), 0, r * Math.sin(a1))
    }
  }
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2
    pts.push(0, 0, 0, radius * Math.cos(a), 0, radius * Math.sin(a))
  }
  return new Float32Array(pts)
}

interface GalacticGridProps {
  radius: number
  /** Khoảng cách giữa hai vòng (đv cảnh; 50 đv = 5.000 năm ánh sáng). */
  ringStep?: number
}

/** Lưới tham chiếu toạ độ thiên hà (lớp Grid). Mờ, không che cảnh. */
export function GalacticGrid({ radius, ringStep = 50 }: GalacticGridProps) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(buildGrid(radius, ringStep), 3))
    return g
  }, [radius, ringStep])
  const material = useMemo(
    () =>
      new LineBasicMaterial({
        color: '#7fb6ff',
        transparent: true,
        opacity: 0.14,
        depthTest: false,
        depthWrite: false,
      }),
    [],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  return <lineSegments geometry={geometry} material={material} frustumCulled={false} />
}
