import { EXO_SYSTEMS } from '@/features/exoplanets/model'
import { SUN_POSITION } from '@/features/objects/coordinates'
import type { CreatedObject, CreatedPlanet, CreatedStar, SurfaceType, Vec3 } from '@/types/creation'
import {
  LIMITS,
  MAX_PLANETS_PER_HOST,
  MIN_STAR_SEPARATION_UNITS,
  PLACEMENT_BOUNDS,
  SURFACE_COLOR,
} from './limits'
import { habitableZoneAu, hashUnit, minPeriapsisAu } from './physics'
import { t } from '@/i18n'

let counter = 0
/** Mã mới: chữ + số, khớp bộ lọc mã khi nhập file. */
export function newId(prefix: 'p' | 's'): string {
  return `c${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`
}

export const isStar = (o: CreatedObject): o is CreatedStar => o.kind === 'star'
export const isPlanet = (o: CreatedObject): o is CreatedPlanet => o.kind === 'planet'

export function starById(objects: readonly CreatedObject[], id: string): CreatedStar | null {
  const o = objects.find((x) => x.id === id)
  return o && isStar(o) ? o : null
}

export function planetsOf(objects: readonly CreatedObject[], hostId: string): CreatedPlanet[] {
  return objects.filter((o): o is CreatedPlanet => isPlanet(o) && o.hostId === hostId)
}

const LETTERS = 'bcdefghijklmnopq'

/**
 * Tên gợi ý cho hành tinh mới của sao: "<sao> b", "<sao> c"… (kiểu đặt tên ngoại hành tinh); quanh
 * Mặt Trời: "Hành tinh mới", "Hành tinh mới 2"… Bỏ qua tên đã dùng.
 */
export function suggestPlanetName(hostName: string, taken: readonly string[]): string {
  if (hostName === 'Mặt Trời' || hostName === 'Sun') {
    const base = t('Hành tinh mới', 'New planet')
    for (let k = 1; ; k++) {
      const name = k === 1 ? base : `${base} ${k}`
      if (!taken.includes(name)) return name
    }
  }
  for (const l of LETTERS) {
    const name = `${hostName} ${l}`
    if (!taken.includes(name)) return name
  }
  return `${hostName} ${taken.length + 1}`
}

const STAR_NAMES = ['Aurora', 'Lumen', 'Vesper', 'Solenne', 'Astra', 'Corvin', 'Elara', 'Nyx']

export function suggestStarName(taken: readonly string[]): string {
  for (let round = 0; ; round++) {
    for (const n of STAR_NAMES) {
      const name = round === 0 ? n : `${n} ${round + 1}`
      if (!taken.includes(name)) return name
    }
  }
}

/** Ngôi sao mặc định (giống Mặt Trời một chút) tại `position`. */
export function defaultStar(position: Vec3, taken: readonly string[]): CreatedStar {
  return {
    kind: 'star',
    id: newId('s'),
    name: suggestStarName(taken),
    position,
    radiusSolar: 1.2,
    color: '#ffe2b8',
    luminosity: 1.6,
    glow: 0.6,
    createdAt: Date.now(),
  }
}

/**
 * Hành tinh mặc định quanh sao chủ: ngoài hành tinh tự tạo xa nhất (hoặc ở vùng ở được nếu chưa có),
 * bề mặt đại dương, một vệ tinh.
 */
export function defaultPlanet(
  hostId: string,
  hostName: string,
  host: CreatedStar | null,
  siblings: readonly CreatedPlanet[],
): CreatedPlanet {
  const minA = host ? minPeriapsisAu(host.radiusSolar) * 1.3 : 0.3
  const outer = Math.max(0, ...siblings.map((p) => p.orbit.aAu))
  const a = outer > 0 ? outer * 1.6 : Math.max(minA, habitableZoneAu(host?.luminosity ?? 1) * 1.2)
  const id = newId('p')
  return {
    kind: 'planet',
    id,
    name: suggestPlanetName(
      hostName,
      siblings.map((p) => p.name),
    ),
    hostId,
    radiusEarth: 1.4,
    color: SURFACE_COLOR.ocean,
    surface: 'ocean',
    atmosphere: true,
    atmosphereColor: '#6fa8ff',
    rings: false,
    moons: 1,
    dayHours: 26,
    orbit: {
      aAu: Math.min(LIMITS.aAu[1], round(a, 3)),
      e: 0.02,
      iDeg: 1.5,
      phaseDeg: Math.round(hashUnit(id) * 360),
      nodeDeg: 40,
    },
    createdAt: Date.now(),
  }
}

const round = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits

/**
 * Sinh `count` hành tinh cho một hệ sao (tất định theo id sao): khoảng cách tăng theo cấp số nhân
 * từ ngoài sao; trong vùng ở được là đá/sa mạc/dung nham, quanh đó đại dương, ngoài xa khí / băng.
 */
export function generateSystemPlanets(star: CreatedStar, count: number): CreatedPlanet[] {
  const hz = habitableZoneAu(star.luminosity)
  const minA = minPeriapsisAu(star.radiusSolar) * 1.5
  let a = Math.max(minA, hz * (0.35 + hashUnit(star.id, 1) * 0.15))
  const planets: CreatedPlanet[] = []
  const taken: string[] = []
  for (let k = 0; k < count; k++) {
    const r = (salt: number) => hashUnit(star.id, 100 + k * 10 + salt)
    const x = a / hz
    const surface: SurfaceType =
      x < 0.6
        ? r(1) < 0.5
          ? 'lava'
          : 'rocky'
        : x < 0.85
          ? 'desert'
          : x < 1.7
            ? 'ocean'
            : x < 6
              ? 'gas'
              : r(1) < 0.5
                ? 'ice'
                : 'gas'
    const gas = surface === 'gas'
    const radiusEarth = round(gas ? 4 + r(2) * 8 : 0.4 + r(2) * 1.6, 2)
    const name = suggestPlanetName(star.name, taken)
    taken.push(name)
    planets.push({
      kind: 'planet',
      id: `${star.id}-p${k + 1}`,
      name,
      hostId: star.id,
      radiusEarth,
      color: jitterColor(SURFACE_COLOR[surface], r(3)),
      surface,
      atmosphere: surface === 'ocean' || surface === 'desert' || (gas && r(4) < 0.3),
      atmosphereColor: surface === 'desert' ? '#ffb27a' : '#6fa8ff',
      rings: gas && r(5) < 0.45,
      moons: gas ? 1 + Math.floor(r(6) * 4) : Math.floor(r(6) * 2),
      dayHours: round(gas ? 9 + r(7) * 8 : 15 + r(7) * 40, 1),
      orbit: {
        aAu: round(Math.min(a, LIMITS.aAu[1]), 3),
        e: round(r(8) * 0.12, 3),
        iDeg: round(r(9) * 4, 1),
        phaseDeg: Math.round(r(10) * 360),
        nodeDeg: Math.round(r(11) * 360),
      },
      createdAt: star.createdAt,
    })
    a *= 1.55 + r(12) * 0.5
  }
  return planets
}

/** Đổi nhẹ độ sáng màu (các hành tinh cùng loại không giống hệt nhau). */
function jitterColor(hex: string, t: number): string {
  const k = 0.85 + t * 0.3
  return `#${[1, 3, 5]
    .map((i) =>
      Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/** Lý do không đặt được sao ở `position` (null = hợp lệ). `excludeId`: sao đang sửa. */
export function starPlacementError(
  position: Vec3,
  objects: readonly CreatedObject[],
  excludeId?: string,
): string | null {
  const [x, y, z] = position
  if (Math.hypot(x, z) > PLACEMENT_BOUNDS.radius || Math.abs(y) > PLACEMENT_BOUNDS.halfThickness) {
    return t('Vị trí nằm ngoài đĩa thiên hà.', 'The position is outside the galactic disc.')
  }
  const near = (p: readonly number[]) =>
    Math.hypot(x - p[0], y - p[1], z - p[2]) < MIN_STAR_SEPARATION_UNITS
  if (near(SUN_POSITION))
    return t(
      'Quá gần Mặt Trời (cần cách ít nhất 1,5 năm ánh sáng).',
      'Too close to the Sun (must be at least 1.5 light-years away).',
    )
  const other =
    EXO_SYSTEMS.find((s) => near(s.position)) ??
    objects.find((o) => isStar(o) && o.id !== excludeId && near(o.position))
  return other
    ? t(
        `Quá gần ${other.name} (cần cách ít nhất 1,5 năm ánh sáng).`,
        `Too close to ${other.name} (must be at least 1.5 light-years away).`,
      )
    : null
}

/** Lý do quỹ đạo không hợp lệ (null = hợp lệ): cận điểm phải ở ngoài sao chủ. */
export function planetOrbitError(planet: CreatedPlanet, host: CreatedStar | null): string | null {
  const minQ = host ? minPeriapsisAu(host.radiusSolar) : 0.15
  const q = planet.orbit.aAu * (1 - planet.orbit.e)
  return q < minQ
    ? t(
        `Cận điểm ${q.toFixed(2)} AU nằm quá sát sao chủ (tối thiểu ${minQ.toFixed(2)} AU).`,
        `Periapsis ${q.toFixed(2)} AU is too close to the host star (minimum ${minQ.toFixed(2)} AU).`,
      )
    : null
}

/** Sao chủ còn chỗ cho hành tinh mới không. */
export function hostIsFull(objects: readonly CreatedObject[], hostId: string): boolean {
  return planetsOf(objects, hostId).length >= MAX_PLANETS_PER_HOST
}

/**
 * Bản sao: hành tinh → cùng sao chủ, lệch pha 60°; sao → dời ra cạnh (thử vài hướng tới khi hợp lệ)
 * kèm bản sao mọi hành tinh. Trả về các đối tượng mới (đối tượng chính đứng đầu) hoặc null.
 */
export function duplicateObject(
  objects: readonly CreatedObject[],
  id: string,
): CreatedObject[] | null {
  const src = objects.find((o) => o.id === id)
  if (!src) return null
  const now = Date.now()
  if (isPlanet(src)) {
    if (hostIsFull(objects, src.hostId)) return null
    return [
      {
        ...src,
        id: newId('p'),
        name: copyName(src.name, objects),
        orbit: { ...src.orbit, phaseDeg: (src.orbit.phaseDeg + 60) % 360 },
        createdAt: now,
      },
    ]
  }
  const step = MIN_STAR_SEPARATION_UNITS * 1.4
  const dirs: Vec3[] = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 0, 1],
    [0, 0, -1],
    [0.7, 0, 0.7],
    [-0.7, 0, -0.7],
  ]
  for (let ring = 1; ring <= 4; ring++) {
    for (const d of dirs) {
      const position: Vec3 = [
        src.position[0] + d[0] * step * ring,
        src.position[1],
        src.position[2] + d[2] * step * ring,
      ]
      if (starPlacementError(position, objects)) continue
      const star: CreatedStar = {
        ...src,
        id: newId('s'),
        name: copyName(src.name, objects),
        position,
        createdAt: now,
      }
      const planets = planetsOf(objects, src.id).map((p) => ({
        ...p,
        id: newId('p'),
        hostId: star.id,
        name: p.name.startsWith(src.name) ? star.name + p.name.slice(src.name.length) : p.name,
        createdAt: now,
      }))
      return [star, ...planets]
    }
  }
  return null
}

function copyName(name: string, objects: readonly CreatedObject[]): string {
  const taken = new Set(objects.map((o) => o.name))
  const base = `${name} (${t('bản sao', 'copy')})`.slice(0, LIMITS.nameMax)
  if (!taken.has(base)) return base
  for (let k = 2; ; k++) {
    const n = `${name} (${t('bản sao', 'copy')} ${k})`.slice(0, LIMITS.nameMax)
    if (!taken.has(n)) return n
  }
}

/** Đối tượng bị xoá kèm khi xoá `id` (sao → mọi hành tinh của nó). */
export function cascadeIds(objects: readonly CreatedObject[], id: string): string[] {
  return [id, ...objects.filter((o) => isPlanet(o) && o.hostId === id).map((o) => o.id)]
}
