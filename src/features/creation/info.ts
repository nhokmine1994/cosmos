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
import { t } from '@/i18n'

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
  e.host?.name ?? (e.object.hostId === 'sun' ? t('Mặt Trời', 'Sun') : '—')

export function createdName(e: CreatedEntity): string {
  return e.kind === 'moon' ? e.moon.name : e.object.name
}

export function createdSubtitle(e: CreatedEntity): string {
  if (e.kind === 'star') return t('Ngôi sao tự tạo', 'Custom star')
  if (e.kind === 'moon')
    return `${t('Vệ tinh tự tạo · quanh', 'Custom moon · around')} ${e.object.name}`
  return `${t('Hành tinh tự tạo', 'Custom planet')} · ${SURFACE_LABEL[e.object.surface]} · ${t('quanh', 'around')} ${hostLabel(e)}`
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
      { label: t('Bán kính', 'Radius'), value: `${n(s.radiusSolar, 2)} R☉` },
      {
        label: t('Độ sáng', 'Luminosity'),
        value: `${n(s.luminosity, s.luminosity < 10 ? 2 : 0)} L☉`,
      },
      { label: t('Khối lượng', 'Mass'), value: `${n(starMass(s.luminosity), 2)} M☉` },
      {
        label: t('Vùng ở được', 'Habitable zone'),
        value: `≈ ${formatAu(habitableZoneAu(s.luminosity))}`,
      },
      { label: t('Hành tinh', 'Planets'), value: String(planets) },
    ]
  }
  if (e.kind === 'moon') {
    const periodDays = 360 / e.moon.ratePerDay
    return [
      { label: t('Bán kính', 'Radius'), value: `${n(e.moon.radiusKm, 0)} km` },
      { label: t('Cách hành tinh', 'From planet'), value: `${n(e.moon.aKm, 0)} km` },
      { label: t('Chu kỳ quỹ đạo', 'Orbital period'), value: formatDays(periodDays) },
    ]
  }
  const p = e.object
  const period = orbitalPeriodDays(p.orbit.aAu, hostMass(e.host))
  return [
    { label: t('Sao chủ', 'Host star'), value: hostLabel(e) },
    { label: t('Bán kính', 'Radius'), value: `${n(p.radiusEarth, 2)} R⊕` },
    {
      label: t('Khối lượng ước', 'Estimated mass'),
      value: `${n(planetMassEarth(p.radiusEarth), 2)} M⊕`,
    },
    { label: t('Bán trục lớn', 'Semi-major axis'), value: formatAu(p.orbit.aAu) },
    { label: t('Tâm sai', 'Eccentricity'), value: n(p.orbit.e, 2) },
    { label: t('Độ nghiêng', 'Inclination'), value: `${n(p.orbit.iDeg, 1)}°` },
    { label: t('Chu kỳ quỹ đạo', 'Orbital period'), value: formatDays(period) },
    { label: t('Ngày dài', 'Day length'), value: formatDays(p.dayHours / 24) },
    {
      label: t('Đặc điểm', 'Features'),
      value:
        [
          p.atmosphere && t('khí quyển', 'atmosphere'),
          p.rings && t('vành đai', 'rings'),
          p.moons > 0 && `${p.moons} ${t('vệ tinh', 'moons')}`,
        ]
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
