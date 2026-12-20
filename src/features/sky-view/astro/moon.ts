import { DEG } from '@/features/solar-system/ephemeris/kepler'
import type { Vec3 } from '@/features/solar-system/ephemeris/frames'

/** [D, M, M', F, kinh độ (1e-6 °), khoảng cách (1e-3 km)] — Meeus, Astronomical Algorithms, bảng 47.A (số hạng lớn). */
const LON_DIST: readonly (readonly number[])[] = [
  [0, 0, 1, 0, 6288774, -20905355],
  [2, 0, -1, 0, 1274027, -3699111],
  [2, 0, 0, 0, 658314, -2955968],
  [0, 0, 2, 0, 213618, -569925],
  [0, 1, 0, 0, -185116, 48888],
  [0, 0, 0, 2, -114332, -3149],
  [2, 0, -2, 0, 58793, 246158],
  [2, -1, -1, 0, 57066, -152138],
  [2, 0, 1, 0, 53322, -170733],
  [2, -1, 0, 0, 45758, -204586],
  [0, 1, -1, 0, -40923, -129620],
  [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755],
  [2, 0, 0, -2, 15327, 10321],
  [0, 0, 1, 2, -12528, 0],
  [0, 0, 1, -2, 10980, 79661],
  [4, 0, -1, 0, 10675, -34782],
  [0, 0, 3, 0, 10034, -23210],
  [4, 0, -2, 0, 8548, -21636],
  [2, 1, -1, 0, -7888, 24208],
  [2, 1, 0, 0, -6766, 30824],
  [1, 0, -1, 0, -5163, -8379],
  [1, 1, 0, 0, 4987, -16675],
  [2, -1, 1, 0, 4036, -12831],
  [2, 0, 2, 0, 3994, -10445],
  [4, 0, 0, 0, 3861, -11650],
  [2, 0, -3, 0, 3665, 14403],
  [0, 1, -2, 0, -2689, -7003],
  [2, 0, -1, 2, -2602, 0],
  [2, -1, -2, 0, 2390, 10056],
  [1, 0, 1, 0, -2348, 6322],
  [2, -2, 0, 0, 2236, -9884],
]

/** [D, M, M', F, vĩ độ (1e-6 °)] — bảng 47.B (số hạng lớn). */
const LAT: readonly (readonly number[])[] = [
  [0, 0, 0, 1, 5128122],
  [0, 0, 1, 1, 280602],
  [0, 0, 1, -1, 277693],
  [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413],
  [2, 0, -1, -1, 46271],
  [2, 0, 0, 1, 32573],
  [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266],
  [0, 0, 2, -1, 8822],
  [2, -1, 0, -1, 8216],
  [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200],
  [2, 1, 0, -1, -3359],
  [2, -1, -1, 1, 2463],
  [2, -1, 0, 1, 2211],
  [2, -1, -1, -1, 2065],
  [0, 1, -1, -1, -1870],
  [4, 0, -1, -1, 1828],
  [0, 1, 0, 1, -1794],
]

export interface MoonEcliptic {
  /** Kinh độ / vĩ độ hoàng đạo địa tâm (độ, điểm xuân phân trung bình của ngày). */
  lon: number
  lat: number
  distanceKm: number
}

/** Vị trí địa tâm của Mặt Trăng; `T` = thế kỷ từ J2000 theo giờ động lực (TT). Sai số cỡ 0,01°. */
export function moonEcliptic(T: number): MoonEcliptic {
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T
  const D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * DEG
  const M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T * T) * DEG
  const Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * DEG
  const F = (93.272095 + 483202.0175233 * T - 0.0036539 * T * T) * DEG
  const A1 = (119.75 + 131.849 * T) * DEG
  const A3 = (313.45 + 481266.484 * T) * DEG
  const L = Lp * DEG
  const E = 1 - 0.002516 * T - 0.0000074 * T * T
  // Quỹ đạo Trái Đất tròn dần: số hạng chứa M nhân E (chứa 2M nhân E²).
  const e = (m: number) => (m === 0 ? 1 : Math.abs(m) === 1 ? E : E * E)
  let l = 3958 * Math.sin(A1) + 1962 * Math.sin(L - F)
  let r = 0
  for (const [d, m, mp, f, sl, sr] of LON_DIST) {
    const a = d * D + m * M + mp * Mp + f * F
    l += sl * e(m) * Math.sin(a)
    r += sr * e(m) * Math.cos(a)
  }
  let b = -2235 * Math.sin(L) + 382 * Math.sin(A3)
  for (const [d, m, mp, f, sb] of LAT) {
    b += sb * e(m) * Math.sin(d * D + m * M + mp * Mp + f * F)
  }
  return {
    lon: (((Lp + l * 1e-6) % 360) + 360) % 360,
    lat: b * 1e-6,
    distanceKm: 385000.56 + r * 1e-3,
  }
}

/** Vị trí địa tâm (km, xích đạo trung bình của ngày). */
export function moonEquatorialOfDate(T: number): Vec3 {
  const { lon, lat, distanceKm } = moonEcliptic(T)
  const eps = (23.4392911 - 0.0130042 * T) * DEG
  const cb = Math.cos(lat * DEG)
  const x = cb * Math.cos(lon * DEG)
  const y = cb * Math.sin(lon * DEG)
  const z = Math.sin(lat * DEG)
  return [
    distanceKm * x,
    distanceKm * (Math.cos(eps) * y - Math.sin(eps) * z),
    distanceKm * (Math.sin(eps) * y + Math.cos(eps) * z),
  ]
}
