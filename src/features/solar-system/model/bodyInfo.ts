import type { CatalogFact, DataClass } from '@/types/celestial'
import { BODIES, BODY_INDEX, bodyPositionAt, type SystemBody } from './solarSystem'
import { locale, t } from '@/i18n'

/** Ngày trong một năm Julius. */
const DAYS_PER_YEAR = 365.25

export const BODY_KIND_LABEL: Record<SystemBody['kind'], string> = {
  get sun() {
    return t('Sao', 'Star')
  },
  get planet() {
    return t('Hành tinh', 'Planet')
  },
  get moon() {
    return t('Vệ tinh', 'Moon')
  },
}

/** Từ khoá loại để tìm theo loại ("hành tinh", "moon"…). */
export const BODY_KIND_KEYWORDS: Record<SystemBody['kind'], string[]> = {
  sun: ['sao', 'star', 'mặt trời'],
  planet: ['hành tinh', 'planet'],
  moon: ['vệ tinh', 'mặt trăng', 'moon', 'satellite'],
}

/** Độ nổi bật cho xếp hạng tìm kiếm: hành tinh > vệ tinh lớn. */
const PROMINENCE: Record<SystemBody['kind'], number> = { sun: 10, planet: 7, moon: 4 }

export function bodyById(id: string): SystemBody | undefined {
  const i = BODY_INDEX.get(id)
  return i === undefined ? undefined : BODIES[i]
}

export function bodyAliases(b: SystemBody): readonly string[] {
  return b.planet?.aliases ?? b.moon?.aliases ?? []
}

export function bodyProminence(b: SystemBody): number {
  return PROMINENCE[b.kind]
}

/** Dòng phụ: loại + mô tả loại / hành tinh mẹ. */
export function bodySubtitle(b: SystemBody): string {
  if (b.kind === 'planet') return `${BODY_KIND_LABEL.planet} · ${b.planet!.type}`
  if (b.kind === 'moon')
    return `${BODY_KIND_LABEL.moon} · ${t('quay quanh', 'orbiting')} ${BODIES[b.parentIndex].name}`
  return t('Sao · Sao lùn vàng G2V', 'Star · G2V yellow dwarf')
}

/** Chu kỳ quỹ đạo (ngày): hành tinh theo định luật Kepler III (a³ = P² năm), vệ tinh theo tốc độ trung bình. */
export function orbitalPeriodDays(b: SystemBody): number | null {
  if (b.planet) return Math.pow(b.planet.orbit.j2000.a, 1.5) * DAYS_PER_YEAR
  if (b.moon) return 360 / Math.abs(b.moon.orbit.ratePerDay)
  return null
}

/** Chu kỳ tự quay sao (sidereal, ngày); âm = quay ngược. */
export function rotationPeriodDays(b: SystemBody): number {
  return 360 / b.rotation.wPerDay
}

export interface BodyDistances {
  /** AU tới Mặt Trời (thật, không phóng đại). */
  sunAu: number
  /** AU tới Trái Đất. */
  earthAu: number
}

export function bodyDistances(id: string, ms: number): BodyDistances {
  const p = bodyPositionAt(id, ms)
  const e = bodyPositionAt('earth', ms)
  return {
    sunAu: Math.hypot(p[0], p[1], p[2]),
    earthAu: Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]),
  }
}

/** Dữ kiện tĩnh của thiên thể: bán kính, chu kỳ, kèm dữ kiện trong JSON. */
export function bodyFacts(b: SystemBody): CatalogFact[] {
  const radiusKm = b.radiusAu * 149_597_870.7
  const facts: CatalogFact[] = [
    { label: t('Bán kính', 'Radius'), value: `${formatNumber(radiusKm, 0)} km`, class: 'observed' },
  ]
  const period = orbitalPeriodDays(b)
  if (period !== null) {
    facts.push({
      label: t('Chu kỳ quỹ đạo', 'Orbital period'),
      value: formatDays(period),
      class: (b.kind === 'planet' ? 'derived' : 'observed') as DataClass,
    })
  }
  return [...facts, ...(b.planet?.facts ?? [])]
}

export function formatNumber(v: number, digits: number): string {
  return v.toLocaleString(locale(), {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  })
}

/** Khoảng thời gian: < 2 ngày → giờ, < 2 năm → ngày, còn lại → năm. */
export function formatDays(days: number): string {
  const d = Math.abs(days)
  if (d < 2) return `${formatNumber(d * 24, 1)} ${t('giờ', 'h')}`
  if (d < 2 * DAYS_PER_YEAR) return `${formatNumber(d, d < 20 ? 2 : 1)} ${t('ngày', 'days')}`
  return `${formatNumber(d / DAYS_PER_YEAR, 2)} ${t('năm', 'years')}`
}

/** Khoảng cách AU; dưới 0,01 AU kèm km (vd. Mặt Trăng). */
export function formatAu(au: number): string {
  if (au < 0.01) return `${formatNumber(au * 149_597_870.7, 0)} km`
  return `${formatNumber(au, au < 1 ? 4 : 3)} AU`
}
