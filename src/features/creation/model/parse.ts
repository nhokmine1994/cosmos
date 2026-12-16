import type { CreatedObject, CreatedPlanet, CreatedStar } from '@/types/creation'
import {
  bool,
  fail,
  hexColor,
  id,
  list,
  num,
  obj,
  oneOf,
  text,
  ValidationError,
  vec3,
} from '@/utils/validate'
import { LIMITS, MAX_STARS, MAX_PLANETS_PER_HOST, SURFACES } from './limits'

/** Tổng số đối tượng tự tạo tối đa trong một file. */
const MAX_OBJECTS = MAX_STARS * (MAX_PLANETS_PER_HOST + 1) + MAX_PLANETS_PER_HOST

const range = (v: unknown, path: string, r: readonly [number, number]) => num(v, path, r[0], r[1])

function parseStar(o: Record<string, unknown>, path: string): CreatedStar {
  return {
    kind: 'star',
    id: id(o.id, `${path}.id`),
    name: text(o.name, LIMITS.nameMax, 'Ngôi sao'),
    position: vec3(o.position, `${path}.position`, 1e4),
    radiusSolar: range(o.radiusSolar, `${path}.radiusSolar`, LIMITS.radiusSolar),
    color: hexColor(o.color, `${path}.color`),
    luminosity: range(o.luminosity, `${path}.luminosity`, LIMITS.luminosity),
    glow: range(o.glow, `${path}.glow`, LIMITS.glow),
    createdAt: num(o.createdAt ?? 0, `${path}.createdAt`, 0),
  }
}

function parsePlanet(o: Record<string, unknown>, path: string): CreatedPlanet {
  const orbit = obj(o.orbit, `${path}.orbit`)
  const dayHours = num(o.dayHours, `${path}.dayHours`, -LIMITS.dayHours[1], LIMITS.dayHours[1])
  if (Math.abs(dayHours) < LIMITS.dayHours[0]) fail(`${path}.dayHours`, 'chu kỳ tự quay quá ngắn')
  return {
    kind: 'planet',
    id: id(o.id, `${path}.id`),
    name: text(o.name, LIMITS.nameMax, 'Hành tinh'),
    hostId: id(o.hostId, `${path}.hostId`),
    radiusEarth: range(o.radiusEarth, `${path}.radiusEarth`, LIMITS.radiusEarth),
    color: hexColor(o.color, `${path}.color`),
    surface: oneOf(o.surface, SURFACES, `${path}.surface`),
    atmosphere: bool(o.atmosphere, `${path}.atmosphere`),
    atmosphereColor: hexColor(o.atmosphereColor ?? '#6fa8ff', `${path}.atmosphereColor`),
    rings: bool(o.rings, `${path}.rings`),
    moons: Math.round(range(o.moons, `${path}.moons`, LIMITS.moons)),
    dayHours,
    orbit: {
      aAu: range(orbit.aAu, `${path}.orbit.aAu`, LIMITS.aAu),
      e: range(orbit.e, `${path}.orbit.e`, LIMITS.e),
      iDeg: range(orbit.iDeg, `${path}.orbit.iDeg`, LIMITS.iDeg),
      phaseDeg: range(orbit.phaseDeg, `${path}.orbit.phaseDeg`, LIMITS.angleDeg),
      nodeDeg: range(orbit.nodeDeg, `${path}.orbit.nodeDeg`, LIMITS.angleDeg),
    },
    createdAt: num(o.createdAt ?? 0, `${path}.createdAt`, 0),
  }
}

/**
 * Danh sách đối tượng tự tạo (file nhập / IndexedDB). Ném ValidationError khi sai kiểu.
 * Sau khi đọc: bỏ mã trùng, bỏ hành tinh mà sao chủ không tồn tại, áp giới hạn số lượng.
 */
export function parseCreations(
  v: unknown,
  path = 'creations',
  skipInvalid = false,
): CreatedObject[] {
  const parseItem = (x: unknown, p: string): CreatedObject => {
    const o = obj(x, p)
    return o.kind === 'star'
      ? parseStar(o, p)
      : o.kind === 'planet'
        ? parsePlanet(o, p)
        : fail(`${p}.kind`, 'cần star hoặc planet')
  }
  const items = list(v, path, MAX_OBJECTS, (x, p) => {
    if (!skipInvalid) return parseItem(x, p)
    try {
      return parseItem(x, p)
    } catch (e) {
      if (e instanceof ValidationError) return null
      throw e
    }
  }).filter((o): o is CreatedObject => o !== null)
  const seen = new Set<string>()
  const stars = items
    .filter((o): o is CreatedStar => o.kind === 'star')
    .filter((o) => !seen.has(o.id) && !!seen.add(o.id))
    .slice(0, MAX_STARS)
  const hosts = new Set(['sun', ...stars.map((s) => s.id)])
  const perHost = new Map<string, number>()
  const planets = items
    .filter((o): o is CreatedPlanet => o.kind === 'planet')
    .filter((p) => {
      if (seen.has(p.id) || !hosts.has(p.hostId)) return false
      const n = perHost.get(p.hostId) ?? 0
      if (n >= MAX_PLANETS_PER_HOST) return false
      perHost.set(p.hostId, n + 1)
      seen.add(p.id)
      return true
    })
  return [...stars, ...planets]
}

/** Đọc dữ liệu đã lưu: mục hỏng bị bỏ qua, không làm hỏng app. */
export function readStoredCreations(v: unknown): CreatedObject[] {
  return Array.isArray(v) ? parseCreations(v, 'creations', true) : []
}
