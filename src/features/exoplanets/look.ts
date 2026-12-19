import { hashUnit } from '@/features/creation/model/physics'
import type { SurfaceType } from '@/types/creation'
import { t } from '@/i18n'

export type PlanetClass = 'rocky' | 'sub-neptune' | 'giant'

/** Vẻ ngoài MINH HOẠ: đoán từ kích thước và nhiệt độ, không phải ảnh hay quan sát bề mặt. */
export interface PlanetLook {
  class: PlanetClass
  surface: SurfaceType
  color: string
  atmosphere: boolean
  atmosphereColor: string
}

/**
 * Trên ~1,8 R⊕ hành tinh thường có lớp khí dày; trên ~6 R⊕ là hành tinh khí khổng lồ. Ở sát sao
 * (> 1.000 K) lớp khí nhẹ bị thổi mất nên tới 2 R⊕ vẫn coi là đá (vd. 55 Cancri e).
 */
const ROCKY_MAX = 1.8
const HOT_ROCKY_MAX = 2
const HOT_K = 1000
/** Lớn hơn mức này thì không còn gọi là "cỡ Trái Đất". */
const EARTH_SIZED_MAX = 1.25
const SUB_NEPTUNE_MAX = 6

export function planetClass(radiusEarth: number, tempK: number): PlanetClass {
  if (radiusEarth < (tempK > HOT_K ? HOT_ROCKY_MAX : ROCKY_MAX)) return 'rocky'
  return radiusEarth < SUB_NEPTUNE_MAX ? 'sub-neptune' : 'giant'
}

export function planetClassLabel(c: PlanetClass, radiusEarth: number): string {
  if (c === 'rocky')
    return radiusEarth <= EARTH_SIZED_MAX
      ? t('Cỡ Trái Đất, có lẽ bằng đá', 'Earth-sized, probably rocky')
      : t('Siêu Trái Đất, có lẽ bằng đá', 'Super-Earth, probably rocky')
  if (c === 'sub-neptune') return t('Nhỏ hơn Sao Hải Vương', 'Sub-Neptune')
  return t('Hành tinh khí khổng lồ', 'Gas giant')
}

const choose = (id: string, list: readonly string[]) =>
  list[Math.min(list.length - 1, Math.floor(hashUnit(id, 21) * list.length))]

/**
 * Màu đã đo được từ ánh sáng phản xạ. HD 189733 b: xanh lam đậm (Hubble, Evans et al. 2013).
 */
const MEASURED_COLOR: Record<string, string> = { 'exo-hd-189733-b': '#6c9bff' }

export const hasMeasuredColor = (id: string) => Object.hasOwn(MEASURED_COLOR, id)

/** Nhiệt độ tính theo Kelvin; cùng một hành tinh luôn ra cùng một vẻ. */
export function lookOf(id: string, radiusEarth: number, tempK: number): PlanetLook {
  const c = planetClass(radiusEarth, tempK)
  if (c === 'giant') {
    const color =
      MEASURED_COLOR[id] ??
      (tempK > 1500
        ? choose(id, ['#b8573a', '#a5482f'])
        : tempK > 700
          ? choose(id, ['#d39a6a', '#c98457', '#dcae7c'])
          : choose(id, ['#d8c39c', '#c9b28a', '#cfc6b4']))
    return { class: c, surface: 'gas', color, atmosphere: true, atmosphereColor: color }
  }
  if (c === 'sub-neptune') {
    const color =
      tempK > 700
        ? choose(id, ['#c7a98c', '#b99a8f', '#cdb79a'])
        : choose(id, ['#a3d3f2', '#aee3ea', '#a9c3ff'])
    return { class: c, surface: 'gas', color, atmosphere: true, atmosphereColor: color }
  }
  const rocky = (surface: SurfaceType, color: string, atmosphereColor?: string): PlanetLook => ({
    class: c,
    surface,
    color,
    atmosphere: !!atmosphereColor,
    atmosphereColor: atmosphereColor ?? '#9fb8d8',
  })
  if (tempK > HOT_K) return rocky('lava', '#ff7a3c')
  if (tempK > 300)
    return hashUnit(id, 22) < 0.5
      ? rocky('rocky', choose(id, ['#a89684', '#9a8f8a', '#b08a6c']))
      : rocky('desert', choose(id, ['#d19a5f', '#c4834f', '#d8b27a']))
  if (tempK > 215) return rocky('ocean', choose(id, ['#a8d4ff', '#b3e0ee', '#9fc8ff']), '#7fb4ff')
  return rocky('ice', choose(id, ['#cfe2ee', '#c3d4e4', '#dbe4e8']), '#b8d4ea')
}
