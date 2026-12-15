import { createElementRegistry } from '@/utils/elementRegistry'

/** Nhãn DOM của thiên thể trong danh mục. */
export const catalogLabels = createElementRegistry()

export const registerLabelElement = catalogLabels.register
export const labelElements = catalogLabels.entries
