import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { EARTH_KM } from '../config'
import { directionFromLatLon, MAX_MERCATOR_LAT } from '../tiles/mercator'

const SEGMENTS = 128
const RINGS = 6

/** Chỏm cực (Web Mercator dừng ở ±85,05°): mặt cầu phẳng dùng texture nền, chờm nhẹ dưới các ô. */
export function createPolarCap(sign: 1 | -1): BufferGeometry {
  const row = SEGMENTS + 1
  const count = row * (RINGS + 1)
  const position = new Float32Array(count * 3)
  const normal = new Float32Array(count * 3)
  const baseUv = new Float32Array(count * 2)
  const index: number[] = []
  const edge = MAX_MERCATOR_LAT - 0.15
  const d = new Vector3()
  for (let j = 0; j <= RINGS; j++) {
    const lat = sign * (edge + ((90 - edge) * j) / RINGS) * (Math.PI / 180)
    for (let i = 0; i <= SEGMENTS; i++) {
      const k = j * row + i
      const u = i / SEGMENTS
      directionFromLatLon(lat, (u * 2 - 1) * Math.PI, d)
      d.toArray(normal, k * 3)
      d.multiplyScalar(EARTH_KM - (j === 0 ? 0.5 : 0)).toArray(position, k * 3)
      baseUv.set([u, 0.5 + lat / Math.PI], k * 2)
      if (j < RINGS && i < SEGMENTS) {
        const up = k + row
        if (sign > 0) index.push(k, k + 1, up, k + 1, up + 1, up)
        else index.push(k, up, k + 1, k + 1, up, up + 1)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('normal', new BufferAttribute(normal, 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2))
  g.setAttribute('baseUv', new BufferAttribute(baseUv, 2))
  g.setIndex(index)
  return g
}
