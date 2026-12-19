import { focusAny } from '@/app/navigation'
import { useMemo, useState } from 'react'
import { SearchPanel, type SearchItem, type SearchSection } from '@/components/search/SearchPanel'
import { EXO_SYSTEMS } from '@/features/exoplanets'
import { CATALOG, popularObjects } from '@/features/objects'
import { useCreationStore } from '@/stores/useCreationStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useUiStore } from '@/stores/useUiStore'
import { searchObjects, toSearchItem } from './objectInfo'
import { t } from '@/i18n'

/** Gợi ý phổ biến: vài hành tinh tiêu biểu rồi các thiên thể nổi bật của danh mục. */
const POPULAR = [
  ...['earth', 'mars', 'jupiter', 'saturn'],
  ...popularObjects(CATALOG).map((o) => o.id),
].slice(0, 10)

/** Vài hệ hành tinh xa tiêu biểu; danh sách đủ nằm ở bảng riêng. */
const EXO_PICKS = ['trappist-1', 'proxima', 'kepler-90', '51-peg'].flatMap((key) =>
  EXO_SYSTEMS.filter((s) => s.key === key).map((s) => s.id),
)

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
        {
          title: t('Kết quả', 'Results'),
          items: lookup(searchObjects(query, created).map((r) => r.item.id)),
        },
      ]
    }
    return [
      {
        title: t('Tìm gần đây', 'Recent searches'),
        items: lookup(history),
        action: { label: t('Xoá lịch sử', 'Clear history'), onClick: clearHistory },
      },
      { title: t('Yêu thích', 'Favorites'), items: lookup(bookmarks) },
      { title: t('Phổ biến', 'Popular'), items: lookup(POPULAR) },
      { title: t('Hệ hành tinh xa', 'Exoplanet systems'), items: lookup(EXO_PICKS) },
    ]
  }, [query, history, bookmarks, clearHistory, created])

  return (
    <SearchPanel
      query={query}
      onQueryChange={setQuery}
      sections={sections}
      emptyText={t(
        'Không tìm thấy thiên thể nào. Thử tên khác hoặc loại (sao, tinh vân, lỗ đen, hành tinh, vệ tinh, tự tạo).',
        'No objects found. Try another name or a type (star, nebula, black hole, planet, moon, custom).',
      )}
      onClose={close}
      onPick={(id) => {
        pushHistory(id)
        close()
        focusAny(id)
      }}
    />
  )
}
