import type { CatalogKind, DataClass } from '@/types/celestial'

const nf = (max: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: max })

/** Khoảng cách năm ánh sáng dễ đọc: 4,24 · 642,5 · 26.670 năm ánh sáng. */
export function formatLightYears(ly: number): string {
  if (ly < 0.01) return '< 0,01 năm ánh sáng'
  const digits = ly < 10 ? 2 : ly < 1000 ? 1 : 0
  return `${nf(digits).format(ly)} năm ánh sáng`
}

export const KIND_LABEL: Record<CatalogKind, string> = {
  star: 'Sao',
  nebula: 'Tinh vân',
  'black-hole': 'Lỗ đen',
}

/** Nhãn nguồn gốc dữ liệu (spec §9) hiển thị trong Inspector. */
export const DATA_CLASS_LABEL: Record<DataClass, string> = {
  observed: 'Quan sát',
  derived: 'Suy ra',
  simulated: 'Mô phỏng',
}
