/** Một ứng viên đã chiếu lên màn hình (toạ độ CSS px tính từ góc trên trái canvas). */
export interface ScreenCandidate {
  id: string
  x: number
  y: number
  /** Khoảng cách tới camera: hoà khoảng cách màn hình thì chọn vật gần hơn. */
  depth: number
  /** Bán kính bắt chuột (px). */
  radius: number
}

/**
 * Chọn đối tượng dưới con trỏ: trong số ứng viên mà con trỏ nằm trong bán kính, lấy cái có
 * khoảng cách màn hình tương đối (d / radius) nhỏ nhất; gần bằng nhau (±10%) thì ưu tiên vật gần camera.
 * Thuần (không phụ thuộc three.js) để kiểm thử.
 */
export function pickCandidate(
  candidates: readonly ScreenCandidate[],
  x: number,
  y: number,
): string | null {
  let best: ScreenCandidate | null = null
  let bestScore = Infinity
  for (const c of candidates) {
    const d = Math.hypot(c.x - x, c.y - y)
    if (d > c.radius) continue
    const score = d / c.radius
    if (
      score < bestScore - 0.1 ||
      (Math.abs(score - bestScore) <= 0.1 && best !== null && c.depth < best.depth)
    ) {
      best = c
      bestScore = Math.min(score, bestScore)
    }
  }
  return best?.id ?? null
}
