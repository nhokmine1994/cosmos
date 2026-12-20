import names from '@/data/bright-star-names.json'
import { BODIES } from '@/features/solar-system/model/solarSystem'
import { t } from '@/i18n'
import { createElementRegistry } from '@/utils/elementRegistry'
import { SKY_PLANETS } from '../astro/sky'

export interface SkyLabelItem {
  id: string
  name: string
}

/** Nhãn DOM của bầu trời (vị trí do SkyView ghi mỗi frame). */
export const skyLabels = createElementRegistry()

export interface NamedStar {
  id: string
  vi: string
  en: string
  ra: number
  dec: number
  mag: number
}
export const NAMED_STARS: readonly NamedStar[] = names.stars

export const directionId = (index: number) => `dir-${index}`

/** Tám hướng, bắt đầu từ Bắc, theo chiều kim đồng hồ. */
export function directionNames(): string[] {
  return [
    t('Bắc', 'N'),
    t('Đông Bắc', 'NE'),
    t('Đông', 'E'),
    t('Đông Nam', 'SE'),
    t('Nam', 'S'),
    t('Tây Nam', 'SW'),
    t('Tây', 'W'),
    t('Tây Bắc', 'NW'),
  ]
}

/** Mọi nhãn theo ngôn ngữ hiện tại. */
export function skyLabelItems(): SkyLabelItem[] {
  const shown = new Set(['sun', 'moon', ...SKY_PLANETS])
  return [
    ...directionNames().map((name, i) => ({ id: directionId(i), name })),
    ...BODIES.filter((b) => shown.has(b.id)).map((b) => ({ id: `sky-${b.id}`, name: b.name })),
    ...NAMED_STARS.map((s) => ({ id: s.id, name: t(s.vi, s.en) })),
  ]
}
