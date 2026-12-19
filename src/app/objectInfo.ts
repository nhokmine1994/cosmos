import type { SearchItem } from '@/components/search/SearchPanel'
import type { CreatedObject } from '@/types/creation'
import {
  CATALOG,
  catalogSearchable,
  createSearchIndex,
  getCatalogObject,
  KIND_LABEL,
  type Searchable,
} from '@/features/objects'
import {
  createdEntity,
  createdName,
  createdSearchables,
  createdSubtitle,
} from '@/features/creation'
import {
  exoName,
  exoSearchables,
  exoSubtitle,
  getExoSystem,
  planetCount,
} from '@/features/exoplanets'
import {
  englishName,
  getGaiaStar,
  SELECTABLE_GAIA_STARS,
  type NamedGaiaStar,
} from '@/features/nearby-stars'
import { t } from '@/i18n'
import {
  BODIES,
  BODY_KIND_KEYWORDS,
  bodyAliases,
  bodyById,
  bodyProminence,
  bodySubtitle,
} from '@/features/solar-system'

/**
 * Tra cứu chung cho mọi đối tượng chọn được (danh mục thiên hà + Hệ Mặt Trời): tên, dòng phụ,
 * mục tìm kiếm. Mặt Trời có ở cả hai nguồn — dùng bản danh mục (đầy đủ dữ kiện hơn).
 */
export function objectName(id: string): string | undefined {
  const known =
    getCatalogObject(id)?.name ?? bodyById(id)?.name ?? getGaiaStar(id)?.name ?? exoName(id)
  if (known) return known
  const e = createdEntity(id)
  return e && createdName(e)
}

export function objectSubtitle(id: string): string | undefined {
  const o = getCatalogObject(id)
  const exo = getExoSystem(id)
  const planets = exo ? ` · ${planetCount(exo.planets.length)}` : ''
  if (o) return `${KIND_LABEL[o.kind]} · ${o.type}${planets}`
  const b = bodyById(id)
  if (b) return bodySubtitle(b)
  const g = getGaiaStar(id)
  if (g) return gaiaSubtitle(g) + planets
  const x = exoSubtitle(id)
  if (x) return x
  const e = createdEntity(id)
  return e && createdSubtitle(e)
}

export function toSearchItem(id: string): SearchItem | undefined {
  const name = objectName(id)
  return name ? { id, name, detail: objectSubtitle(id) ?? '' } : undefined
}

const SYSTEM_SEARCHABLES: Searchable[] = BODIES.filter((b) => !getCatalogObject(b.id)).map((b) => ({
  id: b.id,
  name: b.name,
  aliases: bodyAliases(b),
  typeLabels: [b.planet?.type ?? '', ...BODY_KIND_KEYWORDS[b.kind]],
  prominence: bodyProminence(b),
}))

/** Sao lân cận có tên (Gaia DR3): tìm được bằng tên Việt và Anh. */
const GAIA_SEARCHABLES: Searchable[] = SELECTABLE_GAIA_STARS.map((s) => ({
  id: s.id,
  name: s.name,
  aliases: [englishName(s.id) ?? s.name, `Gaia DR3 ${s.sourceId}`],
  typeLabels: ['sao', 'star', 'sao lân cận', 'nearby star', 'gaia'],
  prominence: 0.35,
}))

const searchBuiltIn = createSearchIndex<Searchable>([
  ...CATALOG.map(catalogSearchable),
  ...SYSTEM_SEARCHABLES,
  ...GAIA_SEARCHABLES,
  ...exoSearchables(),
])

/** Chỉ mục đối tượng tự tạo — dựng lại khi danh sách đổi (tham chiếu mảng mới). */
let createdIndex: {
  objects: readonly CreatedObject[]
  search: ReturnType<typeof createSearchIndex>
} | null = null

/** Tìm trong danh mục, Hệ Mặt Trời và đối tượng tự tạo; gộp theo điểm. */
export function searchObjects(query: string, objects: readonly CreatedObject[], limit = 8) {
  if (createdIndex?.objects !== objects) {
    createdIndex = { objects, search: createSearchIndex(createdSearchables(objects)) }
  }
  return [...searchBuiltIn(query, limit), ...createdIndex.search(query, limit)]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

/** Dòng phụ của sao Gaia: "Sao · Sao lùn đỏ (Gaia DR3)" theo màu BP−RP. */
export function gaiaSubtitle(s: NamedGaiaStar): string {
  return `${KIND_LABEL.star} · ${gaiaType(s)}`
}

/** Phân loại thô theo màu BP−RP (sao lùn dãy chính). */
export function gaiaType(s: Pick<NamedGaiaStar, 'bpRp'>): string {
  const c = s.bpRp ?? 2.5
  if (c >= 1.84) return t('Sao lùn đỏ (Gaia DR3)', 'Red dwarf (Gaia DR3)')
  if (c >= 1.08) return t('Sao lùn cam (Gaia DR3)', 'Orange dwarf (Gaia DR3)')
  if (c >= 0.73) return t('Sao lùn vàng (Gaia DR3)', 'Yellow dwarf (Gaia DR3)')
  return t('Sao (Gaia DR3)', 'Star (Gaia DR3)')
}
