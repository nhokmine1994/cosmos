import type { ElementRegistry } from '@/utils/elementRegistry'
import { layoutLabels, type LabelCandidate } from './labelLayout'

/**
 * Chọn nhãn không chồng nhau rồi ghi vị trí vào phần tử DOM (data-visible, data-selected,
 * transform). Nhãn không được chọn thì ẩn.
 */
export function placeLabels(
  registry: ElementRegistry,
  labels: readonly LabelCandidate[],
  selectedId: string | null,
) {
  const shown = layoutLabels(labels)
  const byId = new Map(labels.map((l) => [l.id, l]))
  for (const [id, el] of registry.entries()) {
    const l = shown.has(id) ? byId.get(id) : undefined
    if (l) {
      el.style.transform = `translate3d(${l.x.toFixed(1)}px, ${(l.y - l.height / 2).toFixed(1)}px, 0)`
      el.dataset.visible = 'true'
      el.dataset.selected = String(id === selectedId)
    } else el.dataset.visible = 'false'
  }
}
