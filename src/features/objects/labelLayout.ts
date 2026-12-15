/** Ứng viên nhãn trên màn hình. */
export interface LabelCandidate {
  id: string
  /** Góc trái-giữa của nhãn (CSS px). */
  x: number
  y: number
  width: number
  height: number
  /** Ưu tiên cao đặt trước (đang chọn, đang rê chuột, nổi bật). */
  priority: number
}

/**
 * Chọn các nhãn không chồng nhau, theo thứ tự ưu tiên giảm dần (tham lam). Với vài chục nhãn
 * so từng cặp là đủ nhanh.
 */
export function layoutLabels(candidates: readonly LabelCandidate[], padding = 2): Set<string> {
  const placed: LabelCandidate[] = []
  const sorted = [...candidates].sort((a, b) => b.priority - a.priority)
  for (const c of sorted) {
    const top = c.y - c.height / 2
    const overlaps = placed.some((p) => {
      const pTop = p.y - p.height / 2
      return (
        c.x < p.x + p.width + padding &&
        p.x < c.x + c.width + padding &&
        top < pTop + p.height + padding &&
        pTop < top + c.height + padding
      )
    })
    if (!overlaps) placed.push(c)
  }
  return new Set(placed.map((p) => p.id))
}

/** Khoảng cách (đv cảnh) dưới đó nhãn của đối tượng hiện ra: đối tượng nổi bật thấy từ xa hơn. */
export function labelDistance(prominence: number): number {
  return 25 + 260 * prominence * prominence
}
