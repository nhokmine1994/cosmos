import { DEG } from '@/features/solar-system/ephemeris/kepler'
import type { Vec3 } from '@/features/solar-system/ephemeris/frames'
import { centuriesSinceJ2000, daysSinceJ2000 } from '@/features/solar-system/ephemeris/time'

/** Ba trục của người đứng trên mặt đất (xích đạo J2000). */
export interface HorizonFrame {
  east: Vec3
  north: Vec3
  up: Vec3
  /** Vị trí người đứng so với tâm Trái Đất (km, xích đạo J2000). */
  position: Vec3
}

export const dot = (a: readonly number[], b: readonly number[]) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const sub = (a: readonly number[], b: readonly number[]): Vec3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
]
export const normalize = (a: readonly number[]): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
/** Góc giữa hai hướng (độ), chính xác cả khi rất nhỏ. */
export function separationDeg(a: readonly number[], b: readonly number[]): number {
  const u = normalize(a)
  const v = normalize(b)
  return (2 * Math.asin(Math.min(1, Math.hypot(...sub(u, v)) / 2))) / DEG
}

/** Xích đạo trung bình của ngày → xích đạo J2000 (tuế sai IAU 1976). */
export function precessToJ2000(v: readonly number[], T: number): Vec3 {
  const as = DEG / 3600
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T ** 3) * as
  const z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T ** 3) * as
  const th = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T ** 3) * as
  const [ca, sa] = [Math.cos(zeta), Math.sin(zeta)]
  const [cz, sz] = [Math.cos(z), Math.sin(z)]
  const [ct, st] = [Math.cos(th), Math.sin(th)]
  // Chuyển vị của ma trận J2000 → ngày.
  return [
    (ca * ct * cz - sa * sz) * v[0] + (ca * ct * sz + sa * cz) * v[1] + ca * st * v[2],
    (-sa * ct * cz - ca * sz) * v[0] + (-sa * ct * sz + ca * cz) * v[1] - sa * st * v[2],
    -st * cz * v[0] - st * sz * v[1] + ct * v[2],
  ]
}

/** Giờ sao địa phương (độ). */
export function localSiderealDeg(ms: number, lon: number): number {
  const T = centuriesSinceJ2000(ms)
  const gmst = 280.46061837 + 360.98564736629 * daysSinceJ2000(ms) + 0.000387933 * T * T
  return (((gmst + lon) % 360) + 360) % 360
}

const EARTH_RADIUS_KM = 6378.14
/** Tỉ số bán kính cực / xích đạo. */
const POLAR_RATIO = 0.99664719

/** Trục chân trời tại vĩ độ / kinh độ (độ, Đông dương) lúc `ms`. */
export function horizonFrame(ms: number, lat: number, lon: number): HorizonFrame {
  const T = centuriesSinceJ2000(ms)
  const lst = localSiderealDeg(ms, lon) * DEG
  const [cl, sl] = [Math.cos(lst), Math.sin(lst)]
  const phi = lat * DEG
  const [cp, sp] = [Math.cos(phi), Math.sin(phi)]
  const u = Math.atan2(POLAR_RATIO * sp, cp)
  const rc = EARTH_RADIUS_KM * Math.cos(u)
  const rs = EARTH_RADIUS_KM * POLAR_RATIO * Math.sin(u)
  return {
    east: precessToJ2000([-sl, cl, 0], T),
    north: precessToJ2000([-sp * cl, -sp * sl, cp], T),
    up: precessToJ2000([cp * cl, cp * sl, sp], T),
    position: precessToJ2000([rc * cl, rc * sl, rs], T),
  }
}

export interface AltAz {
  /** Độ cao trên chân trời (độ). */
  alt: number
  /** Phương vị (độ): 0 = Bắc, 90 = Đông. */
  az: number
}

export function altAz(dir: readonly number[], f: HorizonFrame): AltAz {
  const d = normalize(dir)
  return {
    alt: Math.asin(Math.max(-1, Math.min(1, dot(d, f.up)))) / DEG,
    az: (Math.atan2(dot(d, f.east), dot(d, f.north)) / DEG + 360) % 360,
  }
}

/** Khí quyển nâng vật sát chân trời lên bao nhiêu độ (công thức Sæmundsson). */
export function refractionDeg(alt: number): number {
  if (alt < -1.5) return 0
  return 1.02 / Math.tan((alt + 10.3 / (alt + 5.11)) * DEG) / 60
}

/** Hướng trong hệ tại chỗ của camera: x = Đông, y = lên, z = Nam. */
export function localDirection({ alt, az }: AltAz): Vec3 {
  const c = Math.cos(alt * DEG)
  return [c * Math.sin(az * DEG), Math.sin(alt * DEG), -c * Math.cos(az * DEG)]
}
