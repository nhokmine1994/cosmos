/**
 * Phần tử DOM của nhãn theo id đối tượng. Lớp nhãn (ngoài canvas) đăng ký phần tử; vòng lặp
 * frame (trong canvas) ghi vị trí trực tiếp vào style — không re-render React mỗi frame.
 */
const elements = new Map<string, HTMLElement>()

export function registerLabelElement(id: string, el: HTMLElement | null) {
  if (el) elements.set(id, el)
  else elements.delete(id)
}

export function labelElement(id: string): HTMLElement | undefined {
  return elements.get(id)
}

export function labelElements(): ReadonlyMap<string, HTMLElement> {
  return elements
}
