import {
  EARTH_RADIUS_KM,
  exaggeratedStarRadiusAu,
  hashUnit,
  KM_PER_AU,
  starRadiusAu,
} from '@/features/creation/model/physics'
import { planetClassLabel } from '@/features/exoplanets/look'
import type { ExoPlanet, ExoSystem } from '@/features/exoplanets/model'
import { SUN_POSITION } from '@/features/objects/coordinates'
import type { BodyRotation, PlanetOrbit } from '@/types/solarSystem'
import { eclipticToScene, raDecToScene } from '../ephemeris/frames'
import { DEG } from '../ephemeris/kepler'
import { DAYS_PER_CENTURY } from '../ephemeris/time'
import { exaggeratedPlanetRadius } from './sizeScale'
import type { SystemBody, SystemModel } from './solarSystem'

const ECLIPTIC_POLE = { ra: 270, dec: 66.5607 }
const ECLIPTIC_POLE_SCENE = raDecToScene(ECLIPTIC_POLE.ra, ECLIPTIC_POLE.dec)
const ECLIPTIC_X = eclipticToScene([1, 0, 0])
const ECLIPTIC_Y = eclipticToScene([0, 1, 0])
const J2000_JD = 2_451_545
/** Quay khoá thuỷ triều khi ở gần sao (một mặt luôn hướng về sao); xa hơn thì quay ~1 ngày. */
const TIDAL_LOCK_AU = 0.5
/** Sao + hành tinh trong cùng chiếm tối đa phần này của khoảng cách gần nhất giữa chúng. */
const INNER_FILL = 0.5
/** Hai hành tinh kề nhau chiếm tối đa phần này của khe giữa hai quỹ đạo. */
const GAP_FILL = 0.35

/**
 * Ánh sáng chiếu hành tinh gần trắng hơn màu sao: mắt tự cân bằng trắng, và nếu không thì mọi hành
 * tinh quanh sao lùn đỏ đều thành màu gạch tối.
 */
const LIGHT_WHITENESS = 0.85

const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const mod360 = (d: number) => ((d % 360) + 360) % 360

/**
 * Hướng từ sao chủ về Trái Đất, chiếu lên mặt phẳng quỹ đạo quy ước (kinh độ, độ). Lúc đi qua trước
 * sao (nhìn từ Trái Đất), hành tinh nằm ở hướng này.
 */
export function earthwardLongitude(system: ExoSystem): number {
  const d = SUN_POSITION.map((v, k) => v - system.position[k])
  return mod360(Math.atan2(dot(d, ECLIPTIC_Y), dot(d, ECLIPTIC_X)) / DEG)
}

/** Kinh độ trung bình lúc hành tinh ở kinh độ thật `longitude`. */
function meanLongitudeAt(longitude: number, varpi: number, e: number): number {
  const nu = (longitude - varpi) * DEG
  const E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2))
  return varpi + (E - e * Math.sin(E)) / DEG
}

/**
 * Quỹ đạo: a, e, chu kỳ theo số đo. Mọi hành tinh nằm trên một mặt phẳng quy ước; hướng cận điểm
 * minh hoạ. Pha lấy từ giờ đi qua trước sao nếu có, không có thì chọn cố định theo mã.
 */
export function exoOrbit(p: ExoPlanet, earthward: number): PlanetOrbit {
  const e = p.e ?? 0
  const varpi = hashUnit(p.id, 31) * 360
  const L =
    p.conjunctionJd === null
      ? hashUnit(p.id, 32) * 360
      : meanLongitudeAt(earthward, varpi, e) +
        360 * (((J2000_JD - p.conjunctionJd) / p.periodDays) % 1)
  return {
    j2000: { a: p.aAu, e, i: 0, L: mod360(L), varpi, node: 0 },
    perCentury: { a: 0, e: 0, i: 0, L: (360 * DAYS_PER_CENTURY) / p.periodDays, varpi: 0, node: 0 },
  }
}

/**
 * Hệ số co của thang phóng đại trong một hệ (≤ 1): hệ chật như TRAPPIST-1 phải co lại để các thiên
 * thể không chạm nhau. Một hệ số chung nên tỉ lệ giữa các hành tinh giữ nguyên.
 */
export function compactScale(system: ExoSystem): number {
  const r = (p: ExoPlanet) => exaggeratedPlanetRadius(p.radiusEarth * EARTH_RADIUS_KM)
  const { planets, star } = system
  const first = planets[0]
  let k =
    (INNER_FILL * first.aAu * (1 - (first.e ?? 0))) /
    (exaggeratedStarRadiusAu(star.radiusSolar) + r(first))
  for (let i = 1; i < planets.length; i++) {
    const [p, q] = [planets[i - 1], planets[i]]
    const gap = q.aAu * (1 - (q.e ?? 0)) - p.aAu * (1 + (p.e ?? 0))
    k = Math.min(k, (GAP_FILL * gap) / (r(p) + r(q)))
  }
  return Math.min(1, k)
}

function planetRotation(p: ExoPlanet): BodyRotation {
  const days = p.aAu < TIDAL_LOCK_AU ? p.periodDays : 0.6 + hashUnit(p.id, 33)
  return { poleRA: ECLIPTIC_POLE.ra, poleDec: ECLIPTIC_POLE.dec, w0: 0, wPerDay: 360 / days }
}

/** Thiên thể của hệ: sao chủ ở chỉ số 0, rồi hành tinh từ trong ra ngoài. */
function exoBodies(system: ExoSystem): SystemBody[] {
  const k = compactScale(system)
  const earthward = earthwardLongitude(system)
  const starRadius = starRadiusAu(system.star.radiusSolar)
  const star: SystemBody = {
    id: system.id,
    name: system.name,
    kind: 'sun',
    parentIndex: -1,
    radiusAu: starRadius,
    exaggeratedRadiusAu: Math.max(starRadius, exaggeratedStarRadiusAu(system.star.radiusSolar) * k),
    color: system.color,
    pole: ECLIPTIC_POLE_SCENE,
    rotation: { poleRA: ECLIPTIC_POLE.ra, poleDec: ECLIPTIC_POLE.dec, w0: 0, wPerDay: 14 },
    created: {
      source: system,
      tint: system.color,
      glow: 0.5,
      luminosity: system.star.luminositySolar,
      lightWhiteness: LIGHT_WHITENESS,
    },
  }
  Object.defineProperty(star, 'name', { get: () => system.name, enumerable: true })
  const planets = system.planets.map((p): SystemBody => {
    const radiusKm = p.radiusEarth * EARTH_RADIUS_KM
    const rotation = planetRotation(p)
    const radiusAu = radiusKm / KM_PER_AU
    return {
      id: p.id,
      name: p.name,
      kind: 'planet',
      parentIndex: -1,
      radiusAu,
      exaggeratedRadiusAu: Math.max(radiusAu, exaggeratedPlanetRadius(radiusKm) * k),
      color: p.look.color,
      pole: ECLIPTIC_POLE_SCENE,
      rotation,
      planet: {
        id: p.id,
        name: p.name,
        aliases: [],
        type: planetClassLabel(p.look.class, p.radiusEarth),
        radiusKm,
        color: p.look.color,
        texture: `custom-${p.look.surface}`,
        atmosphere: p.look.atmosphere,
        rotation,
        orbit: exoOrbit(p, earthward),
        description: '',
        facts: [],
      },
      created: { source: p, tint: p.look.color, atmosphereColor: p.look.atmosphereColor },
    }
  })
  return [star, ...planets]
}

const cache = new Map<string, SystemModel>()

/** Mô hình của một hệ có thật (dựng một lần; dữ liệu không đổi khi app chạy). */
export function exoSystemModel(system: ExoSystem): SystemModel {
  let model = cache.get(system.id)
  if (!model) {
    const bodies = exoBodies(system)
    model = { hostId: system.id, bodies, index: new Map(bodies.map((b, i) => [b.id, i])) }
    cache.set(system.id, model)
  }
  return model
}
