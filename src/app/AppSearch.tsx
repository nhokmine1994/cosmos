import { focusAny } from '@/app/navigation'
import { useMemo, useState } from 'react'
import { SearchPanel, type SearchItem, type SearchSection } from '@/components/search/SearchPanel'
import {
  CATALOG,
  catalogSearchable,
  createSearchIndex,
  getCatalogObject,
  KIND_LABEL,
  popularObjects,
} from '@/features/objects'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CatalogObject } from '@/types/celestial'

const search = createSearchIndex(CATALOG.map(catalogSearchable))
const POPULAR = popularObjects(CATALOG)

const toItem = (o: CatalogObject): SearchItem => ({
  id: o.id,
  name: o.name,
  detail: `${KIND_LABEL[o.kind]} · ${o.type}`,
})

/** Ghép ô tìm kiếm với danh mục: kết quả, lịch sử, gợi ý phổ biến; chọn = Focus. */
export function AppSearch() {
  const [query, setQuery] = useState('')
  const history = useLibraryStore((s) => s.searchHistory)
  const bookmarks = useLibraryStore((s) => s.bookmarks)
  const pushHistory = useLibraryStore((s) => s.pushSearchHistory)
  const clearHistory = useLibraryStore((s) => s.clearSearchHistory)
  const close = useUiStore((s) => s.closePanel)

  const sections = useMemo<SearchSection[]>(() => {
    if (query.trim()) {
      return [{ title: 'Kết quả', items: search(query).map((r) => toItem(r.item.object)) }]
    }
    const lookup = (ids: string[]) =>
      ids
        .map(getCatalogObject)
        .filter((o): o is CatalogObject => !!o)
        .map(toItem)
    return [
      {
        title: 'Tìm gần đây',
        items: lookup(history),
        action: { label: 'Xoá lịch sử', onClick: clearHistory },
      },
      { title: 'Đã đánh dấu', items: lookup(bookmarks) },
      { title: 'Phổ biến', items: POPULAR.map(toItem) },
    ]
  }, [query, history, bookmarks, clearHistory])

  return (
    <SearchPanel
      query={query}
      onQueryChange={setQuery}
      sections={sections}
      emptyText="Không tìm thấy thiên thể nào. Thử tên khác hoặc loại (sao, tinh vân, lỗ đen)."
      onClose={close}
      onPick={(id) => {
        pushHistory(id)
        close()
        focusAny(id)
      }}
    />
  )
}
