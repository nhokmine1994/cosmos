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
  const known = getCatalogObject(id)?.name ?? bodyById(id)?.name
  if (known) return known
  const e = createdEntity(id)
  return e && createdName(e)
}

export function objectSubtitle(id: string): string | undefined {
  const o = getCatalogObject(id)
  if (o) return `${KIND_LABEL[o.kind]} · ${o.type}`
  const b = bodyById(id)
  if (b) return bodySubtitle(b)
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

const searchBuiltIn = createSearchIndex<Searchable>([
  ...CATALOG.map(catalogSearchable),
  ...SYSTEM_SEARCHABLES,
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
