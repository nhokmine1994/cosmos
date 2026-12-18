import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  cascadeIds,
  duplicateObject,
  generateSystemPlanets,
  isStar,
} from '@/features/creation/model/factory'
import {
  commit,
  EMPTY_HISTORY,
  redo,
  removeIds,
  undo,
  upsert,
  type CreationHistory,
} from '@/features/creation/model/history'
import { readStoredCreations } from '@/features/creation/model/parse'
import { idbStorage } from '@/services/idbStorage'
import type { CreatedObject, Vec3 } from '@/types/creation'
import { t } from '@/i18n'

/** Đặt sao theo tia từ camera: gốc + hướng (đơn vị cảnh) + khoảng cách (ly). */
export interface StarPlacement {
  origin: Vec3
  dir: Vec3
  distanceLy: number
}

/** Form đang mở trong Studio. Đối tượng nháp hiện ngay trong cảnh (xem trước). */
export interface CreationDraft {
  mode: 'create' | 'edit'
  object: CreatedObject
  /** Tạo sao / hệ sao: số hành tinh sinh kèm. */
  planetCount: number
  /** Giá trị lúc mở form (nút Đặt lại). */
  initial: { object: CreatedObject; planetCount: number; placement: StarPlacement | null }
  /** null = giữ nguyên vị trí sao (sửa) hoặc không phải sao. */
  placement: StarPlacement | null
}

interface CreationState extends CreationHistory {
  draft: CreationDraft | null

  setDraft: (draft: CreationDraft | null) => void
  /** Sửa đối tượng nháp (và số hành tinh / vị trí). */
  updateDraft: (patch: Partial<Pick<CreationDraft, 'object' | 'planetCount' | 'placement'>>) => void
  resetDraft: () => void
  /** Ghi nháp thành một bước lịch sử; trả về id đối tượng chính. */
  commitDraft: () => string | null
  remove: (id: string) => string[]
  duplicate: (id: string) => CreatedObject | null
  clearAll: () => void
  /** Thay toàn bộ (nhập file) — một bước Undo. */
  replaceAll: (objects: readonly CreatedObject[], label: string) => void
  undo: () => string | null
  redo: () => string | null
}

/** Đối tượng mà nháp sẽ tạo / thay (sao mới kèm hành tinh sinh tự động). */
export function draftObjects(d: CreationDraft): CreatedObject[] {
  if (d.mode === 'create' && isStar(d.object)) {
    return [d.object, ...generateSystemPlanets(d.object, d.planetCount)]
  }
  return [d.object]
}

const nameOf = (objects: readonly CreatedObject[], id: string) =>
  objects.find((o) => o.id === id)?.name ?? ''

/**
 * Đối tượng tự tạo + lịch sử Undo/Redo (trong phiên) + form đang mở. Chỉ danh sách đối tượng được
 * lưu (IndexedDB).
 */
export const useCreationStore = create<CreationState>()(
  persist(
    (set, get) => ({
      ...EMPTY_HISTORY,
      draft: null,

      setDraft: (draft) => set({ draft }),
      updateDraft: (patch) => set((s) => (s.draft ? { draft: { ...s.draft, ...patch } } : s)),
      resetDraft: () => set((s) => (s.draft ? { draft: { ...s.draft, ...s.draft.initial } } : s)),
      commitDraft: () => {
        const s = get()
        const d = s.draft
        if (!d) return null
        const items = draftObjects(d)
        const label = `${d.mode === 'create' ? t('Tạo', 'Create') : t('Sửa', 'Edit')} ${d.object.name}`
        set({ ...commit(s, upsert(s.objects, items), label), draft: null })
        return d.object.id
      },
      remove: (id) => {
        const s = get()
        const ids = cascadeIds(s.objects, id)
        const label = `${t('Xoá', 'Delete')} ${nameOf(s.objects, id)}`
        set(commit(s, removeIds(s.objects, ids), label))
        return ids
      },
      duplicate: (id) => {
        const s = get()
        const copies = duplicateObject(s.objects, id)
        if (!copies) return null
        set(
          commit(
            s,
            [...s.objects, ...copies],
            `${t('Nhân bản', 'Duplicate')} ${nameOf(s.objects, id)}`,
          ),
        )
        return copies[0]
      },
      clearAll: () => {
        const s = get()
        if (s.objects.length)
          set(commit(s, [], t('Xoá tất cả đối tượng tự tạo', 'Delete all custom objects')))
      },
      replaceAll: (objects, label) => {
        const s = get()
        set(commit(s, [...objects], label))
      },
      undo: () => {
        const r = undo(get())
        if (!r) return null
        set(r.history)
        return r.label
      },
      redo: () => {
        const r = redo(get())
        if (!r) return null
        set(r.history)
        return r.label
      },
    }),
    {
      name: 'cosmos-creations',
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({ objects: s.objects }),
      merge: (persisted, current) => ({
        ...current,
        objects: readStoredCreations((persisted as { objects?: unknown } | undefined)?.objects),
      }),
    },
  ),
)

let cache: { objects: readonly CreatedObject[]; draft: CreationDraft | null } | null = null
let cached: readonly CreatedObject[] = []

/** Đối tượng đang hiển thị: đã lưu + nháp (xem trước). Cùng tham chiếu khi không đổi. */
export function displayedCreations(
  s: Pick<CreationState, 'objects' | 'draft'> = useCreationStore.getState(),
): readonly CreatedObject[] {
  if (cache && cache.objects === s.objects && cache.draft === s.draft) return cached
  cache = { objects: s.objects, draft: s.draft }
  cached = s.draft ? upsert(s.objects, draftObjects(s.draft)) : s.objects
  return cached
}
