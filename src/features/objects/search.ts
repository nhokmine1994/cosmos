import type { CatalogKind, CatalogObject } from '@/types/celestial'

/** Từ khoá loại (tiếng Việt + Anh) để tìm theo loại: "tinh vân", "black hole"… */
const KIND_KEYWORDS: Record<CatalogKind, string[]> = {
  star: ['sao', 'ngôi sao', 'star'],
  nebula: ['tinh vân', 'nebula'],
  'black-hole': ['lỗ đen', 'hố đen', 'black hole'],
}

/** Chuẩn hoá để so khớp: bỏ dấu tiếng Việt, đ → d, chữ thường, gộp khoảng trắng và dấu câu. */
export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9*]+/g, ' ')
    .trim()
}

/** Khoảng cách Levenshtein có trần (dừng sớm khi vượt `max`). */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      cur.push(v)
      rowMin = Math.min(rowMin, v)
    }
    if (rowMin > max) return max + 1
    prev = cur
  }
  return prev[b.length]
}

/** Điểm khớp của truy vấn với một chuỗi (0 = không khớp). */
function matchScore(query: string, text: string): number {
  if (!text) return 0
  if (text === query) return 100
  if (text.startsWith(query)) return 80
  const words = text.split(' ')
  if (words.some((w) => w.startsWith(query))) return 65
  if (text.includes(query)) return 50
  // Gõ sai một chút: so với từng từ (và cả chuỗi) với dung sai theo độ dài.
  if (query.length >= 4) {
    const tol = query.length >= 7 ? 2 : 1
    const prefixMatch = (w: string) => editDistance(query, w.slice(0, query.length), tol) <= tol
    if (words.some(prefixMatch) || editDistance(query, text, tol) <= tol) return 30
  }
  return 0
}

export interface SearchResult {
  object: CatalogObject
  score: number
}

interface IndexedObject {
  object: CatalogObject
  name: string
  aliases: string[]
  types: string[]
}

/** Tạo chỉ mục tìm kiếm một lần (chuẩn hoá trước tên, tên khác, loại). */
export function createSearchIndex(objects: readonly CatalogObject[]) {
  const index: IndexedObject[] = objects.map((o) => ({
    object: o,
    name: normalizeText(o.name),
    aliases: o.aliases.map(normalizeText),
    types: [o.type, ...KIND_KEYWORDS[o.kind]].map(normalizeText),
  }))

  /** Tìm theo tên / tên khác / loại; kết quả xếp theo điểm rồi độ nổi bật. */
  return function search(query: string, limit = 8): SearchResult[] {
    const q = normalizeText(query)
    if (!q) return []
    const results: SearchResult[] = []
    for (const it of index) {
      const score = Math.max(
        matchScore(q, it.name),
        ...it.aliases.map((a) => matchScore(q, a) * 0.95),
        ...it.types.map((t) => matchScore(q, t) * 0.6),
      )
      if (score > 0) results.push({ object: it.object, score: score + it.object.prominence * 5 })
    }
    results.sort((a, b) => b.score - a.score)
    return results.slice(0, limit)
  }
}

/** Đối tượng nổi bật nhất — gợi ý khi ô tìm kiếm trống. */
export function popularObjects(objects: readonly CatalogObject[], limit = 6): CatalogObject[] {
  return [...objects].sort((a, b) => b.prominence - a.prominence).slice(0, limit)
}
