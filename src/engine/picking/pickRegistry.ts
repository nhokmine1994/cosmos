import { pickCandidate, type ScreenCandidate } from '@/utils/screen/picking'

/** Nguồn ứng viên chọn (marker thiên hà, thiên thể Hệ Mặt Trời…), cập nhật mỗi frame. */
export type PickSource = () => readonly ScreenCandidate[]

const sources = new Set<PickSource>()

export function registerPickSource(source: PickSource): () => void {
  sources.add(source)
  return () => sources.delete(source)
}

/** Đối tượng dưới điểm (x, y) (toạ độ cửa sổ) trong mọi nguồn đang đăng ký. */
export function pickAt(x: number, y: number, minRadius = 0): string | null {
  const all: ScreenCandidate[] = []
  for (const s of sources) all.push(...s())
  return pickCandidate(all, x, y, minRadius)
}
