import { focusAny } from '@/app/navigation'
import { useMemo, useState } from 'react'
import { SearchPanel, type SearchItem, type SearchSection } from '@/components/search/SearchPanel'
import { CATALOG, popularObjects } from '@/features/objects'
import { useCreationStore } from '@/stores/useCreationStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useUiStore } from '@/stores/useUiStore'
import { searchObjects, toSearchItem } from './objectInfo'

/** Gợi ý phổ biến: vài hành tinh tiêu biểu rồi các thiên thể nổi bật của danh mục. */
const POPULAR = [
  ...['earth', 'mars', 'jupiter', 'saturn'],
  ...popularObjects(CATALOG).map((o) => o.id),
].slice(0, 10)

const lookup = (ids: readonly string[]) =>
  ids.map(toSearchItem).filter((it): it is SearchItem => !!it)

/** Ghép ô tìm kiếm với danh mục: kết quả, lịch sử, gợi ý phổ biến; chọn = Focus. */
export function AppSearch() {
  const [query, setQuery] = useState('')
  const history = useLibraryStore((s) => s.searchHistory)
  const bookmarks = useLibraryStore((s) => s.bookmarks)
  const pushHistory = useLibraryStore((s) => s.pushSearchHistory)
  const clearHistory = useLibraryStore((s) => s.clearSearchHistory)
  const close = useUiStore((s) => s.closePanel)
  const created = useCreationStore((s) => s.objects)

  const sections = useMemo<SearchSection[]>(() => {
    if (query.trim()) {
      return [
        { title: 'Kết quả', items: lookup(searchObjects(query, created).map((r) => r.item.id)) },
      ]
    }
    return [
      {
        title: 'Tìm gần đây',
        items: lookup(history),
        action: { label: 'Xoá lịch sử', onClick: clearHistory },
      },
      { title: 'Yêu thích', items: lookup(bookmarks) },
      { title: 'Phổ biến', items: lookup(POPULAR) },
    ]
  }, [query, history, bookmarks, clearHistory, created])

  return (
    <SearchPanel
      query={query}
      onQueryChange={setQuery}
      sections={sections}
      emptyText="Không tìm thấy thiên thể nào. Thử tên khác hoặc loại (sao, tinh vân, lỗ đen, hành tinh, vệ tinh, tự tạo)."
      onClose={close}
      onPick={(id) => {
        pushHistory(id)
        close()
        focusAny(id)
      }}
    />
  )
}
