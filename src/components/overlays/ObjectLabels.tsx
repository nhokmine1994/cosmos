export interface LabelItem {
  id: string
  name: string
}

interface ObjectLabelsProps {
  items: readonly LabelItem[]
  /** Nhận phần tử DOM của từng nhãn; vị trí do vòng lặp frame ghi trực tiếp (data-visible, transform). */
  register: (id: string, el: HTMLElement | null) => void
}

/**
 * Nhãn tên thiên thể nổi trên canvas. Chỉ hiển thị: việc chọn nhãn nào hiện và đặt ở đâu nằm ở
 * features/objects (CatalogMarkers).
 */
export function ObjectLabels({ items, register }: ObjectLabelsProps) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {items.map((it) => (
        <span
          key={it.id}
          ref={(el) => {
            register(it.id, el)
            return () => register(it.id, null)
          }}
          data-visible="false"
          className="absolute top-0 left-0 rounded px-1 text-xs leading-[18px] whitespace-nowrap text-white/75 transition-opacity duration-200 will-change-transform [text-shadow:0_0_4px_#000,0_0_2px_#000] data-[selected=true]:font-semibold data-[selected=true]:text-sky-200 data-[visible=false]:opacity-0"
        >
          {it.name}
        </span>
      ))}
    </div>
  )
}
