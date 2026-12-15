import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** Số mục lịch sử tìm kiếm giữ lại. */
export const SEARCH_HISTORY_LIMIT = 8

interface LibraryState {
  /** Thiên thể đã đánh dấu (id), mới nhất ở đầu. */
  bookmarks: string[]
  /** Thiên thể đã mở từ ô tìm kiếm (id), mới nhất ở đầu. */
  searchHistory: string[]

  toggleBookmark: (id: string) => void
  pushSearchHistory: (id: string) => void
  clearSearchHistory: () => void
}

/** Dữ liệu cá nhân của người dùng (đánh dấu, lịch sử) — được lưu lại. */
export const useLibraryStore = create<LibraryState>()(
  persist(
    (set) => ({
      bookmarks: [],
      searchHistory: [],

      toggleBookmark: (id) =>
        set((s) => ({
          bookmarks: s.bookmarks.includes(id)
            ? s.bookmarks.filter((b) => b !== id)
            : [id, ...s.bookmarks],
        })),
      pushSearchHistory: (id) =>
        set((s) => ({
          searchHistory: [id, ...s.searchHistory.filter((h) => h !== id)].slice(
            0,
            SEARCH_HISTORY_LIMIT,
          ),
        })),
      clearSearchHistory: () => set({ searchHistory: [] }),
    }),
    {
      name: 'cosmos-library',
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
)
