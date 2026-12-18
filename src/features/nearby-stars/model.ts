import named from '@/data/gaia-named.json'
import { galacticToScene } from '@/features/objects/coordinates'
import { pick } from '@/i18n'

/** Thị sai (mas) × khoảng cách (năm ánh sáng) = 1000 × 3,26156. */
export const MAS_LY = 1000 * 3.26156

/** Một sao Gaia DR3 (giá trị quan sát). */
export interface GaiaStar {
  /** Gaia DR3 source_id (chuỗi — vượt quá số nguyên an toàn của JS). */
  sourceId: string
  l: number
  b: number
  /** Thị sai (mas). */
  parallax: number
  /** Cấp sao G. */
  g: number
  /** Màu BP−RP (null khi Gaia không đo). */
  bpRp: number | null
}

export interface NamedGaiaStar extends GaiaStar {
  id: string
  name: string
  /** Trùng thiên thể có sẵn trong danh mục gốc → không tạo mục riêng. */
  catalogId?: string
  position: [number, number, number]
  distanceLy: number
}

export const GAIA_ID_PREFIX = 'gaia-'

export function gaiaId(sourceId: string): string {
  return GAIA_ID_PREFIX + sourceId
}

export function distanceLyOf(s: Pick<GaiaStar, 'parallax'>): number {
  return MAS_LY / s.parallax
}

export function gaiaScenePosition(s: GaiaStar): [number, number, number] {
  return galacticToScene({ l: s.l, b: s.b, distanceLy: distanceLyOf(s) })
}

/** Dòng dữ liệu gọn trong public/data/gaia-nearby.json: [id, l, b, plx, g, bp_rp]. */
export type GaiaRow = [string, number, number, number, number, number | null]

export function parseRow(r: GaiaRow): GaiaStar {
  return { sourceId: r[0], l: r[1], b: r[2], parallax: r[3], g: r[4], bpRp: r[5] }
}

interface NamedEntry {
  id: string
  l: number
  b: number
  plx: number
  g: number
  bprp: number | null
  vi: string
  en: string
  catalogId?: string
}

/** Sao có tên (đóng gói sẵn — tìm kiếm, Inspector, nhãn dùng được trước khi tải file lớn). */
export const NAMED_GAIA_STARS: readonly NamedGaiaStar[] = (named.stars as NamedEntry[]).map((e) => {
  const star: GaiaStar = { sourceId: e.id, l: e.l, b: e.b, parallax: e.plx, g: e.g, bpRp: e.bprp }
  const out: NamedGaiaStar = {
    ...star,
    id: gaiaId(e.id),
    name: e.vi,
    ...(e.catalogId ? { catalogId: e.catalogId } : {}),
    position: gaiaScenePosition(star),
    distanceLy: distanceLyOf(star),
  }
  Object.defineProperty(out, 'name', { get: () => pick(e.vi, e.en), enumerable: true })
  return out
})

/** Sao có tên hiện riêng (bỏ những sao đã có trong danh mục gốc, vd. Proxima Centauri). */
export const SELECTABLE_GAIA_STARS = NAMED_GAIA_STARS.filter((s) => !s.catalogId)

const byId = new Map(SELECTABLE_GAIA_STARS.map((s) => [s.id, s]))

export function getGaiaStar(id: string): NamedGaiaStar | undefined {
  return byId.get(id)
}

export function englishName(id: string): string | undefined {
  const e = (named.stars as NamedEntry[]).find((s) => gaiaId(s.id) === id)
  return e?.en
}

/**
 * Nhiệt độ hiệu dụng ước tính từ màu BP−RP (nội suy bảng sao dãy chính của Pecaut & Mamajek
 * 2013, bản cập nhật 2022). Chỉ đúng cho sao lùn dãy chính — giá trị "Derived".
 */
const TEFF_TABLE: [number, number][] = [
  [-0.1, 11000],
  [0.0, 9700],
  [0.38, 7220],
  [0.56, 6510],
  [0.73, 5920],
  [0.82, 5770],
  [0.98, 5270],
  [1.43, 4440],
  [1.84, 3850],
  [2.24, 3550],
  [2.85, 3200],
  [3.23, 3050],
  [3.8, 2850],
  [4.5, 2570],
]

export function teffFromBpRp(bpRp: number): number {
  const t = TEFF_TABLE
  if (bpRp <= t[0][0]) return t[0][1]
  for (let i = 1; i < t.length; i++) {
    if (bpRp <= t[i][0]) {
      const [x0, y0] = t[i - 1]
      const [x1, y1] = t[i]
      return y0 + ((bpRp - x0) / (x1 - x0)) * (y1 - y0)
    }
  }
  return t[t.length - 1][1]
}

/** Màu xấp xỉ của vật đen ở nhiệt độ T (Kelvin) → [r, g, b] 0–1. */
export function colorFromTeff(teff: number): [number, number, number] {
  const t = teff / 100
  const clamp = (v: number) => Math.min(255, Math.max(0, v)) / 255
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592)
  const g =
    t <= 66
      ? 99.4708025861 * Math.log(t) - 161.1195681661
      : 288.1221695283 * Math.pow(t - 60, -0.0755148492)
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307
  return [clamp(r), clamp(g), clamp(b)]
}

export function colorHex(rgb: [number, number, number]): string {
  return (
    '#' +
    rgb
      .map((c) =>
        Math.round(c * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

/** Cấp sao tuyệt đối G: M = G + 5·log10(thị sai[mas] / 100). */
export function absoluteG(s: Pick<GaiaStar, 'g' | 'parallax'>): number {
  return s.g + 5 * Math.log10(s.parallax / 100)
}
