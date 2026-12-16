import { formatAu, formatDays, formatNumber } from '@/features/solar-system/model/bodyInfo'
import { displayedCreations } from '@/stores/useCreationStore'
import type { CreatedObject, CreatedPlanet, CreatedStar } from '@/types/creation'
import { isPlanet, isStar, starById } from './model/factory'
import { SURFACE_LABEL } from './model/limits'
import {
  generateMoons,
  habitableZoneAu,
  hostMass,
  orbitalPeriodDays,
  planetMassEarth,
  starMass,
  type GeneratedMoon,
} from './model/physics'

/** Mã vệ tinh sinh tự động: `<id hành tinh>-m<k>`. */
const MOON_ID = /^(.+)-m(\d+)$/

export type CreatedEntity =
  | { kind: 'star'; object: CreatedStar }
  | { kind: 'planet'; object: CreatedPlanet; host: CreatedStar | null }
  | { kind: 'moon'; object: CreatedPlanet; moon: GeneratedMoon; host: CreatedStar | null }

/** Tra đối tượng tự tạo theo id (sao, hành tinh, hoặc vệ tinh sinh kèm hành tinh). */
export function createdEntity(
  id: string,
  objects: readonly CreatedObject[] = displayedCreations(),
): CreatedEntity | undefined {
  const o = objects.find((x) => x.id === id)
  if (o) {
    if (isStar(o)) return { kind: 'star', object: o }
    return { kind: 'planet', object: o, host: starById(objects, o.hostId) ?? null }
  }
  const m = MOON_ID.exec(id)
  const parent = m ? objects.find((x) => x.id === m[1]) : undefined
  if (!parent || !isPlanet(parent)) return undefined
  const moon = generateMoons(parent).find((x) => x.id === id)
  if (!moon) return undefined
  return { kind: 'moon', object: parent, moon, host: starById(objects, parent.hostId) ?? null }
}

export const isCreatedId = (id: string) => createdEntity(id) !== undefined

const hostLabel = (e: { object: CreatedPlanet; host: CreatedStar | null }) =>
  e.host?.name ?? (e.object.hostId === 'sun' ? 'Mặt Trời' : '—')

export function createdName(e: CreatedEntity): string {
  return e.kind === 'moon' ? e.moon.name : e.object.name
}

export function createdSubtitle(e: CreatedEntity): string {
  if (e.kind === 'star') return 'Ngôi sao tự tạo'
  if (e.kind === 'moon') return `Vệ tinh tự tạo · quanh ${e.object.name}`
  return `Hành tinh tự tạo · ${SURFACE_LABEL[e.object.surface]} · quanh ${hostLabel(e)}`
}

export interface CreatedRow {
  label: string
  value: string
}

const n = (v: number, digits: number) => formatNumber(v, digits)

/** Dữ kiện hiển thị trong Inspector (đều là số mô phỏng). */
export function createdRows(e: CreatedEntity, objects: readonly CreatedObject[]): CreatedRow[] {
  if (e.kind === 'star') {
    const s = e.object
    const planets = objects.filter((o) => isPlanet(o) && o.hostId === s.id).length
    return [
      { label: 'Bán kính', value: `${n(s.radiusSolar, 2)} R☉` },
      { label: 'Độ sáng', value: `${n(s.luminosity, s.luminosity < 10 ? 2 : 0)} L☉` },
      { label: 'Khối lượng', value: `${n(starMass(s.luminosity), 2)} M☉` },
      { label: 'Vùng ở được', value: `≈ ${formatAu(habitableZoneAu(s.luminosity))}` },
      { label: 'Hành tinh', value: String(planets) },
    ]
  }
  if (e.kind === 'moon') {
    const periodDays = 360 / e.moon.ratePerDay
    return [
      { label: 'Bán kính', value: `${n(e.moon.radiusKm, 0)} km` },
      { label: 'Cách hành tinh', value: `${n(e.moon.aKm, 0)} km` },
      { label: 'Chu kỳ quỹ đạo', value: formatDays(periodDays) },
    ]
  }
  const p = e.object
  const period = orbitalPeriodDays(p.orbit.aAu, hostMass(e.host))
  return [
    { label: 'Sao chủ', value: hostLabel(e) },
    { label: 'Bán kính', value: `${n(p.radiusEarth, 2)} R⊕` },
    { label: 'Khối lượng ước', value: `${n(planetMassEarth(p.radiusEarth), 2)} M⊕` },
    { label: 'Bán trục lớn', value: formatAu(p.orbit.aAu) },
    { label: 'Tâm sai', value: n(p.orbit.e, 2) },
    { label: 'Độ nghiêng', value: `${n(p.orbit.iDeg, 1)}°` },
    { label: 'Chu kỳ quỹ đạo', value: formatDays(period) },
    { label: 'Ngày dài', value: formatDays(p.dayHours / 24) },
    {
      label: 'Đặc điểm',
      value:
        [p.atmosphere && 'khí quyển', p.rings && 'vành đai', p.moons > 0 && `${p.moons} vệ tinh`]
          .filter(Boolean)
          .join(', ') || '—',
    },
  ]
}

/** Từ khoá tìm kiếm theo loại cho đối tượng tự tạo. */
const CREATED_KEYWORDS = ['tự tạo', 'custom', 'created']

/** Mục tìm kiếm cho mọi đối tượng tự tạo (kèm vệ tinh). */
export function createdSearchables(objects: readonly CreatedObject[]) {
  const out: {
    id: string
    name: string
    aliases: string[]
    typeLabels: string[]
    prominence: number
  }[] = []
  for (const o of objects) {
    if (isStar(o)) {
      out.push({
        id: o.id,
        name: o.name,
        aliases: [],
        typeLabels: ['sao', 'ngôi sao', 'star', 'hệ sao', ...CREATED_KEYWORDS],
        prominence: 2,
      })
      continue
    }
    out.push({
      id: o.id,
      name: o.name,
      aliases: [],
      typeLabels: ['hành tinh', 'planet', SURFACE_LABEL[o.surface], ...CREATED_KEYWORDS],
      prominence: 1.5,
    })
    for (const m of generateMoons(o)) {
      out.push({
        id: m.id,
        name: m.name,
        aliases: [],
        typeLabels: ['vệ tinh', 'moon', ...CREATED_KEYWORDS],
        prominence: 0.5,
      })
    }
  }
  return out
}
