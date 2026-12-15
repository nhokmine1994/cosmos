/**
 * Bảng phần tử DOM theo id: lớp DOM (ngoài canvas) đăng ký, vòng lặp frame (trong canvas) ghi
 * style trực tiếp — không re-render React mỗi frame. Mỗi tính năng tạo một bảng riêng.
 */
export function createElementRegistry() {
  const elements = new Map<string, HTMLElement>()
  return {
    register(id: string, el: HTMLElement | null) {
      if (el) elements.set(id, el)
      else elements.delete(id)
    },
    entries(): ReadonlyMap<string, HTMLElement> {
      return elements
    },
  }
}

export type ElementRegistry = ReturnType<typeof createElementRegistry>
