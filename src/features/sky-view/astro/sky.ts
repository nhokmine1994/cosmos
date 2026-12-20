import {
  eclipticToEquatorial,
  equatorialToScene,
  type Vec3,
} from '@/features/solar-system/ephemeris/frames'
import { DEG, planetPositionEcliptic } from '@/features/solar-system/ephemeris/kepler'
import {
  centuriesSinceJ2000,
  DAYS_PER_CENTURY,
  MS_PER_DAY,
} from '@/features/solar-system/ephemeris/time'
import { SOLAR_SYSTEM } from '@/features/solar-system/model/solarSystem'
import { KM_PER_AU } from '@/features/solar-system/model/moons'
import type { PlanetOrbit } from '@/types/solarSystem'
import {
  altAz,
  horizonFrame,
  localDirection,
  normalize,
  precessToJ2000,
  refractionDeg,
  separationDeg,
  sub,
  type AltAz,
  type HorizonFrame,
} from './horizon'
import { moonEquatorialOfDate } from './moon'

/** TT − UTC (giây) hiện nay; lấy chung cho mọi năm: sai nhiều nhất ~1 phút ở đầu thế kỷ 19. */
const DELTA_T_S = 69
const MOON_MASS_FRACTION = 0.0121505
const LIGHT_DAYS_PER_AU = 0.0057755
const SUN_RADIUS_KM = 695_700
const MOON_RADIUS_KM = 1737.4

const ORBITS = new Map<string, PlanetOrbit>(SOLAR_SYSTEM.planets.map((p) => [p.id, p.orbit]))
/** Cấp sao chuẩn V(1,0) và độ giảm theo góc pha (cấp sao mỗi độ, gần đúng). */
const MAGNITUDE: Readonly<Record<string, readonly [number, number]>> = {
  mercury: [-0.6, 0.033],
  venus: [-4.4, 0.013],
  mars: [-1.52, 0.016],
  jupiter: [-9.4, 0.005],
  saturn: [-8.9, 0.04],
  uranus: [-7.19, 0.002],
  neptune: [-6.87, 0],
}
export const SKY_PLANETS = Object.keys(MAGNITUDE)

/** Một thiên thể trên trời: độ cao đã tính khúc xạ. */
export interface SkyBody extends AltAz {
  id: string
  magnitude: number
  /** Hướng nhìn từ chỗ đứng (xích đạo J2000, đơn vị). */
  direction: Vec3
}

export interface SkyState {
  frame: HorizonFrame
  sun: AltAz & { direction: Vec3; radiusDeg: number }
  moon: AltAz & {
    direction: Vec3
    radiusDeg: number
    /** Phần đĩa được chiếu sáng, 0–1. */
    fraction: number
    waxing: boolean
    /** Hướng từ Mặt Trăng tới Mặt Trời (xích đạo J2000, đơn vị). */
    toSun: Vec3
  }
  planets: SkyBody[]
  /** Phần đĩa Mặt Trời còn lộ ra, 0–1 (nhật thực). */
  sunVisible: number
}

/** Vị trí địa tâm của Mặt Trời (km, xích đạo J2000). */
function sunGeocentric(T: number, moon: Vec3): Vec3 {
  const e = eclipticToEquatorial(planetPositionEcliptic(ORBITS.get('earth')!, T))
  // Bảng JPL cho khối tâm Trái Đất – Mặt Trăng.
  return [0, 1, 2].map((k) => -e[k] * KM_PER_AU + moon[k] * MOON_MASS_FRACTION) as Vec3
}

function observed(direction: Vec3, frame: HorizonFrame): AltAz {
  const a = altAz(direction, frame)
  return { az: a.az, alt: a.alt + refractionDeg(a.alt) }
}

/** Phần đĩa bán kính `r` còn lộ khi bị đĩa bán kính `R` có tâm cách `d` che. */
export function uncovered(r: number, R: number, d: number): number {
  if (d >= r + R) return 1
  if (d <= R - r) return 0
  if (d <= r - R) return 1 - (R * R) / (r * r)
  const a = Math.acos((d * d + r * r - R * R) / (2 * d * r))
  const b = Math.acos((d * d + R * R - r * r) / (2 * d * R))
  const overlap = r * r * (a - Math.sin(2 * a) / 2) + R * R * (b - Math.sin(2 * b) / 2)
  return 1 - overlap / (Math.PI * r * r)
}

/** Độ cao Mặt Trời (độ, chưa khúc xạ) — nhẹ, dùng để dò đêm / ngày. */
export function sunAltitude(ms: number, lat: number, lon: number): number {
  const T = centuriesSinceJ2000(ms)
  return altAz(sunGeocentric(T, [0, 0, 0]), horizonFrame(ms, lat, lon)).alt
}

/** Toàn bộ bầu trời nhìn từ một điểm trên mặt đất lúc `ms` (UTC). */
export function computeSky(ms: number, lat: number, lon: number): SkyState {
  const T = centuriesSinceJ2000(ms + DELTA_T_S * 1000)
  const frame = horizonFrame(ms, lat, lon)
  const moonGeo = precessToJ2000(moonEquatorialOfDate(T), T)
  const sunGeo = sunGeocentric(T, moonGeo)

  const sunVec = sub(sunGeo, frame.position)
  const moonVec = sub(moonGeo, frame.position)
  const sunDir = normalize(sunVec)
  const moonDir = normalize(moonVec)
  const sunRadius = Math.asin(SUN_RADIUS_KM / Math.hypot(...sunVec)) / DEG
  const moonRadius = Math.asin(MOON_RADIUS_KM / Math.hypot(...moonVec)) / DEG
  const toSun = normalize(sub(sunGeo, moonGeo))
  const phaseAngle = separationDeg(toSun, [-moonDir[0], -moonDir[1], -moonDir[2]])
  // Trăng lên: Mặt Trăng ở phía Đông Mặt Trời (kinh độ hoàng đạo lớn hơn 0–180°).
  const eclipticLon = (v: Vec3) => {
    const c = Math.cos(23.4392911 * DEG)
    const s = Math.sin(23.4392911 * DEG)
    return Math.atan2(c * v[1] + s * v[2], v[0])
  }
  const waxing = Math.sin(eclipticLon(moonGeo) - eclipticLon(sunGeo)) > 0

  const planets = SKY_PLANETS.map((id): SkyBody => {
    const orbit = ORBITS.get(id)!
    const at = (t: number) => {
      const h = eclipticToEquatorial(planetPositionEcliptic(orbit, t))
      return { h, v: [0, 1, 2].map((k) => h[k] * KM_PER_AU + sunVec[k]) as Vec3 }
    }
    // Ánh sáng đi mất vài phút tới vài giờ: lấy vị trí lúc ánh sáng rời hành tinh.
    const first = Math.hypot(...at(T).v) / KM_PER_AU
    const { h, v } = at(T - (first * LIGHT_DAYS_PER_AU) / DAYS_PER_CENTURY)
    const delta = Math.hypot(...v) / KM_PER_AU
    const r = Math.hypot(...h)
    const phase = separationDeg([-h[0], -h[1], -h[2]], [-v[0], -v[1], -v[2]])
    const [base, slope] = MAGNITUDE[id]
    const direction = normalize(v)
    return {
      id,
      direction,
      magnitude: base + 5 * Math.log10(r * delta) + slope * phase,
      ...observed(direction, frame),
    }
  })

  return {
    frame,
    sun: { ...observed(sunDir, frame), direction: sunDir, radiusDeg: sunRadius },
    moon: {
      ...observed(moonDir, frame),
      direction: moonDir,
      radiusDeg: moonRadius,
      fraction: (1 + Math.cos(phaseAngle * DEG)) / 2,
      waxing,
      toSun,
    },
    planets,
    sunVisible: uncovered(sunRadius, moonRadius, separationDeg(sunDir, moonDir)),
  }
}

/** Vector xích đạo J2000 → hệ tại chỗ của camera (x = Đông, y = lên, z = Nam). */
export function toLocal(v: readonly number[], f: HorizonFrame): Vec3 {
  return [
    v[0] * f.east[0] + v[1] * f.east[1] + v[2] * f.east[2],
    v[0] * f.up[0] + v[1] * f.up[1] + v[2] * f.up[2],
    -(v[0] * f.north[0] + v[1] * f.north[1] + v[2] * f.north[2]),
  ]
}

/** Ba trục tại chỗ (Đông, lên, Nam) trong trục cảnh thiên hà. */
export function sceneAxes(f: HorizonFrame): [Vec3, Vec3, Vec3] {
  const n = equatorialToScene(f.north)
  return [equatorialToScene(f.east), equatorialToScene(f.up), [-n[0], -n[1], -n[2]]]
}

const SCAN_STEP_MS = 5 * 60_000

/**
 * Thời điểm kế tiếp trời tối hẳn (`night`) hoặc sáng rõ. Vùng cực có lúc không đạt: lấy lúc tối /
 * sáng nhất trong 24 giờ tới, `reached` = false.
 */
export function nextDarkOrBright(
  ms: number,
  lat: number,
  lon: number,
  night: boolean,
): { ms: number; reached: boolean } {
  const sign = night ? -1 : 1
  const goal = night ? 18 : 20
  let best = ms
  let bestValue = -Infinity
  for (let k = 1; k * SCAN_STEP_MS <= MS_PER_DAY; k++) {
    const t = ms + k * SCAN_STEP_MS
    const value = sunAltitude(t, lat, lon) * sign
    if (value > goal) return { ms: t, reached: true }
    if (value > bestValue) {
      best = t
      bestValue = value
    }
  }
  // Đêm hè vĩ độ cao: chưa tối hẳn nhưng đủ thấy sao; mùa đông: Mặt Trời thấp vẫn là ngày.
  return { ms: best, reached: bestValue > (night ? 8 : 0) }
}

export { localDirection }
