import type { SearchItem } from '@/components/search/SearchPanel'
import {
  CATALOG,
  catalogSearchable,
  createSearchIndex,
  getCatalogObject,
  KIND_LABEL,
  type Searchable,
} from '@/features/objects'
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
  return getCatalogObject(id)?.name ?? bodyById(id)?.name
}

export function objectSubtitle(id: string): string | undefined {
  const o = getCatalogObject(id)
  if (o) return `${KIND_LABEL[o.kind]} · ${o.type}`
  const b = bodyById(id)
  return b ? bodySubtitle(b) : undefined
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

export const searchObjects = createSearchIndex<Searchable>([
  ...CATALOG.map(catalogSearchable),
  ...SYSTEM_SEARCHABLES,
])
