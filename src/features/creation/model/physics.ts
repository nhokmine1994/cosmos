import type { CreatedPlanet, CreatedStar } from '@/types/creation'

/**
 * Đại lượng suy ra của đối tượng tự tạo (thuần, có test). Đơn giản hoá kiểu dãy chính:
 * khối lượng sao M ≈ L^(1/3,5); chu kỳ quỹ đạo theo Kepler III P² = a³ / M (năm, AU, M☉).
 */

export const KM_PER_AU = 149_597_870.7
export const EARTH_RADIUS_KM = 6371
export const SUN_RADIUS_KM = 695_700
const DAYS_PER_YEAR = 365.25
/** Mặt Trăng: bán trục lớn và chu kỳ (để suy chu kỳ vệ tinh theo Kepler III). */
const MOON_A_KM = 384_400
const MOON_PERIOD_DAYS = 27.3217

/** Khối lượng sao (M☉) từ độ sáng (L☉), kẹp trong khoảng sao thật. */
export function starMass(luminosity: number): number {
  return Math.min(150, Math.max(0.08, Math.pow(luminosity, 1 / 3.5)))
}

/** Khối lượng sao chủ: Mặt Trời = 1. */
export function hostMass(host: CreatedStar | null): number {
  return host ? starMass(host.luminosity) : 1
}

/** Chu kỳ quỹ đạo (ngày) quanh sao khối lượng `massSolar`. */
export function orbitalPeriodDays(aAu: number, massSolar: number): number {
  return Math.sqrt((aAu * aAu * aAu) / massSolar) * DAYS_PER_YEAR
}

/** Khối lượng hành tinh (theo Trái Đất) ước từ bán kính: đá ~R^3,7 (≤ 1,5 R⊕), lớn hơn ~R^2. */
export function planetMassEarth(radiusEarth: number): number {
  return radiusEarth <= 1.5 ? Math.pow(radiusEarth, 3.7) : 4.48 * Math.pow(radiusEarth / 1.5, 2)
}

/** Vùng ở được (AU): nơi có nước lỏng, ~ √L. */
export function habitableZoneAu(luminosity: number): number {
  return Math.sqrt(luminosity)
}

/** Bán kính sao (AU) — thật. */
export function starRadiusAu(radiusSolar: number): number {
  return (radiusSolar * SUN_RADIUS_KM) / KM_PER_AU
}

/** Bán kính hiển thị ở thang phóng đại: Mặt Trời 0,05 AU, tỉ lệ √R; không nhỏ hơn bán kính thật. */
export function exaggeratedStarRadiusAu(radiusSolar: number): number {
  return Math.max(starRadiusAu(radiusSolar), 0.05 * Math.sqrt(radiusSolar))
}

/** Cận điểm tối thiểu (AU) để hành tinh không nằm trong sao (ở thang phóng đại). */
export function minPeriapsisAu(radiusSolar: number): number {
  return exaggeratedStarRadiusAu(radiusSolar) * 2.5
}

/** Một vệ tinh sinh từ hành tinh tự tạo (dữ liệu đủ cho phần tử quỹ đạo trung bình). */
export interface GeneratedMoon {
  id: string
  name: string
  radiusKm: number
  aKm: number
  /** Tốc độ kinh độ trung bình (độ/ngày). */
  ratePerDay: number
  L0: number
  i: number
  color: string
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI']

/** Số giả ngẫu nhiên tất định 0–1 từ chuỗi (FNV-1a + xorshift). */
export function hashUnit(s: string, salt = 0): number {
  let h = 2166136261 ^ salt
  for (let k = 0; k < s.length; k++) {
    h ^= s.charCodeAt(k)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  h ^= h >>> 15
  return (h >>> 0) / 4294967296
}

/**
 * Vệ tinh của hành tinh tự tạo: tất định theo id (đổi tham số khác không làm vệ tinh "nhảy").
 * Khoảng cách 6–40 bán kính hành tinh, tăng dần; chu kỳ theo Kepler III với khối lượng ước lượng.
 */
export function generateMoons(p: CreatedPlanet): GeneratedMoon[] {
  const radiusKm = p.radiusEarth * EARTH_RADIUS_KM
  const mass = planetMassEarth(p.radiusEarth)
  const moons: GeneratedMoon[] = []
  let aR = 6 + hashUnit(p.id, 1) * 4
  for (let k = 0; k < p.moons; k++) {
    const aKm = aR * radiusKm
    const periodDays = MOON_PERIOD_DAYS * Math.sqrt(Math.pow(aKm / MOON_A_KM, 3) / mass)
    const shade = 150 + Math.round(hashUnit(p.id, 10 + k) * 70)
    moons.push({
      id: `${p.id}-m${k + 1}`,
      name: `${p.name} ${ROMAN[k]}`,
      radiusKm: radiusKm * (0.08 + hashUnit(p.id, 20 + k) * 0.17),
      aKm,
      ratePerDay: 360 / periodDays,
      L0: hashUnit(p.id, 30 + k) * 360,
      i: hashUnit(p.id, 40 + k) * 6,
      color: `#${[shade, shade - 8, shade - 16].map((c) => c.toString(16).padStart(2, '0')).join('')}`,
    })
    aR *= 1.6 + hashUnit(p.id, 50 + k) * 0.5
  }
  return moons
}
