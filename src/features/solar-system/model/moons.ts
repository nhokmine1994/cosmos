import type { MoonOrbit } from '@/types/solarSystem'
import { eclipticToScene, type Vec3 } from '../ephemeris/frames'
import { DEG, positionFromElements, solveKepler } from '../ephemeris/kepler'

export const KM_PER_AU = 149_597_870.7

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const normalize = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

const ECLIPTIC_NORTH = eclipticToScene([0, 0, 1])

/**
 * Cơ sở mặt phẳng xích đạo của hành tinh mẹ (trục cảnh): x = nút lên của xích đạo trên hoàng đạo,
 * z = cực Bắc hành tinh, y = z × x.
 */
export function equatorBasis(pole: Vec3): [Vec3, Vec3, Vec3] {
  let n = cross(ECLIPTIC_NORTH, pole)
  if (Math.hypot(...n) < 1e-9) n = [1, 0, 0]
  n = normalize(n)
  return [n, cross(pole, n), pole]
}

/**
 * Vị trí vệ tinh so với hành tinh mẹ (AU, trục cảnh) sau `d` ngày từ J2000.
 * `parentPole` (vector đơn vị, trục cảnh) dùng cho quỹ đạo theo xích đạo hành tinh mẹ.
 */
export function moonOffset(orbit: MoonOrbit, d: number, parentPole: Vec3): Vec3 {
  const L = orbit.L0 + orbit.ratePerDay * d
  const node = orbit.node + orbit.nodeRatePerDay * d
  const varpi = orbit.varpi + orbit.varpiRatePerDay * d
  const E = solveKepler((L - varpi) * DEG, orbit.e)
  const a = orbit.aKm / KM_PER_AU
  if (orbit.frame === 'ecliptic') {
    return eclipticToScene(positionFromElements(a, orbit.e, orbit.i, node, varpi - node, E))
  }
  const [bx, by, bz] = equatorBasis(parentPole)
  const [x, y, z] = positionFromElements(a, orbit.e, orbit.i, node, varpi - node, E)
  return [
    bx[0] * x + by[0] * y + bz[0] * z,
    bx[1] * x + by[1] * y + bz[1] * z,
    bx[2] * x + by[2] * y + bz[2] * z,
  ]
}
