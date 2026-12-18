import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { CameraView } from '@/engine/camera'
import { idbStorage } from '@/services/idbStorage'
import { t } from '@/i18n'

/** Số mục lịch sử tìm kiếm giữ lại. */
export const SEARCH_HISTORY_LIMIT = 8
/** Số góc nhìn đã lưu tối đa (đủ cho một bộ sưu tập, không phình dữ liệu). */
export const SAVED_VIEWS_LIMIT = 50
export const VIEW_NAME_MAX = 60

/** Góc nhìn camera đã đặt tên. */
export interface SavedView {
  id: string
  name: string
  createdAt: number
  view: CameraView
  /** Thời điểm mô phỏng lúc lưu (để xem lại đúng vị trí hành tinh). */
  simTimeMs: number
}

export interface LibraryData {
  /** Thiên thể yêu thích (id), mới nhất ở đầu. */
  bookmarks: string[]
  /** Thiên thể đã mở từ ô tìm kiếm (id), mới nhất ở đầu. */
  searchHistory: string[]
  /** Góc nhìn đã lưu, mới nhất ở đầu. */
  views: SavedView[]
}

interface LibraryState extends LibraryData {
  toggleBookmark: (id: string) => void
  pushSearchHistory: (id: string) => void
  clearSearchHistory: () => void
  addView: (name: string, view: CameraView, simTimeMs: number) => SavedView
  renameView: (id: string, name: string) => void
  removeView: (id: string) => void
  /** Thay toàn bộ (nhập JSON). */
  replaceLibrary: (data: LibraryData) => void
}

export const EMPTY_LIBRARY: LibraryData = { bookmarks: [], searchHistory: [], views: [] }

const cleanName = (name: string, fallback: string) =>
  name.trim().slice(0, VIEW_NAME_MAX) || fallback

let viewCounter = 0
const newViewId = () => `v${Date.now().toString(36)}${(viewCounter++).toString(36)}`

/** Dữ liệu cá nhân của người dùng (yêu thích, lịch sử, góc nhìn) — lưu trong IndexedDB. */
export const useLibraryStore = create<LibraryState>()(
  persist(
    (set) => ({
      ...EMPTY_LIBRARY,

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
      addView: (name, view, simTimeMs) => {
        const saved: SavedView = {
          id: newViewId(),
          name: cleanName(name, t('Góc nhìn', 'View')),
          createdAt: Date.now(),
          view,
          simTimeMs,
        }
        set((s) => ({ views: [saved, ...s.views].slice(0, SAVED_VIEWS_LIMIT) }))
        return saved
      },
      renameView: (id, name) =>
        set((s) => ({
          views: s.views.map((v) => (v.id === id ? { ...v, name: cleanName(name, v.name) } : v)),
        })),
      removeView: (id) => set((s) => ({ views: s.views.filter((v) => v.id !== id) })),
      replaceLibrary: (data) =>
        set({
          bookmarks: [...data.bookmarks],
          searchHistory: data.searchHistory.slice(0, SEARCH_HISTORY_LIMIT),
          views: data.views.slice(0, SAVED_VIEWS_LIMIT),
        }),
    }),
    {
      name: 'cosmos-library',
      version: 2,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({
        bookmarks: s.bookmarks,
        searchHistory: s.searchHistory,
        views: s.views,
      }),
      // v1 → v2: thêm góc nhìn đã lưu.
      migrate: (persisted) => ({ ...EMPTY_LIBRARY, ...(persisted as Partial<LibraryData>) }),
    },
  ),
)
