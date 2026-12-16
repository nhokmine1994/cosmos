import type { CreatedObject } from '@/types/creation'

/** Số bước Undo giữ lại trong phiên. */
export const HISTORY_LIMIT = 100

export interface HistoryEntry {
  objects: readonly CreatedObject[]
  /** Mô tả thao tác (vd. "Tạo Aurora b") — để báo "Đã hoàn tác: …". */
  label: string
}

export interface CreationHistory {
  objects: readonly CreatedObject[]
  past: readonly HistoryEntry[]
  future: readonly HistoryEntry[]
}

export const EMPTY_HISTORY: CreationHistory = { objects: [], past: [], future: [] }

/** Ghi một thao tác: trạng thái cũ vào past, xoá future. Không đổi gì → giữ nguyên. */
export function commit(
  h: CreationHistory,
  objects: readonly CreatedObject[],
  label: string,
): CreationHistory {
  if (objects === h.objects) return h
  return {
    objects,
    past: [...h.past, { objects: h.objects, label }].slice(-HISTORY_LIMIT),
    future: [],
  }
}

/** Hoàn tác: trả về lịch sử mới + nhãn thao tác vừa hoàn tác (null = không có gì). */
export function undo(h: CreationHistory): { history: CreationHistory; label: string } | null {
  const entry = h.past[h.past.length - 1]
  if (!entry) return null
  return {
    label: entry.label,
    history: {
      objects: entry.objects,
      past: h.past.slice(0, -1),
      future: [{ objects: h.objects, label: entry.label }, ...h.future],
    },
  }
}

export function redo(h: CreationHistory): { history: CreationHistory; label: string } | null {
  const entry = h.future[0]
  if (!entry) return null
  return {
    label: entry.label,
    history: {
      objects: entry.objects,
      past: [...h.past, { objects: h.objects, label: entry.label }].slice(-HISTORY_LIMIT),
      future: h.future.slice(1),
    },
  }
}

/** Thay / thêm theo id (giữ thứ tự cũ, mục mới nối cuối). */
export function upsert(
  objects: readonly CreatedObject[],
  items: readonly CreatedObject[],
): CreatedObject[] {
  const byId = new Map(items.map((o) => [o.id, o]))
  const out = objects.map((o) => byId.get(o.id) ?? o)
  const existing = new Set(objects.map((o) => o.id))
  return [...out, ...items.filter((o) => !existing.has(o.id))]
}

export function removeIds(
  objects: readonly CreatedObject[],
  ids: readonly string[],
): CreatedObject[] {
  const drop = new Set(ids)
  return objects.filter((o) => !drop.has(o.id))
}
