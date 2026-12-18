import data from '@/data/celestial-objects.json'
import type { CatalogEntry, CatalogObject } from '@/types/celestial'
import { distanceLy, galacticToScene, SUN_POSITION } from './coordinates'
import { bilingualAliases, localizeEntry } from '@/i18n/data'

/** Tính vị trí trong cảnh cho từng bản ghi (hàm thuần, dùng được trong test). */
export function buildCatalog(entries: readonly CatalogEntry[]): CatalogObject[] {
  return entries.map((e) => {
    const position = e.galactic ? galacticToScene(e.galactic) : SUN_POSITION
    return localizeEntry(
      {
        ...e,
        aliases: bilingualAliases(e.aliases, e.en),
        position,
        distanceFromSunLy: e.galactic ? e.galactic.distanceLy : 0,
        distanceFromCenterLy: distanceLy(position, [0, 0, 0]),
      },
      e.en,
    )
  })
}

/** Danh mục thiên thể mẫu (tĩnh, đóng gói cùng app → chạy được khi không có mạng). */
export const CATALOG: readonly CatalogObject[] = buildCatalog(
  (data as { objects: CatalogEntry[] }).objects,
)

const byId = new Map(CATALOG.map((o) => [o.id, o]))

export function getCatalogObject(id: string): CatalogObject | undefined {
  return byId.get(id)
}
