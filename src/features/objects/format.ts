import type { CatalogKind, DataClass } from '@/types/celestial'
import { locale, t } from '@/i18n'

const nf = (max: number) => new Intl.NumberFormat(locale(), { maximumFractionDigits: max })

/** Khoảng cách năm ánh sáng dễ đọc: 4,24 · 642,5 · 26.670 năm ánh sáng. */
export function formatLightYears(ly: number): string {
  if (ly < 0.01) return t('< 0,01 năm ánh sáng', '< 0.01 light-years')
  const digits = ly < 10 ? 2 : ly < 1000 ? 1 : 0
  return `${nf(digits).format(ly)} ${t('năm ánh sáng', 'light-years')}`
}

/** Nhãn loại (getter: đọc lúc hiển thị nên theo ngôn ngữ hiện tại). */
export const KIND_LABEL: Record<CatalogKind, string> = {
  get star() {
    return t('Sao', 'Star')
  },
  get nebula() {
    return t('Tinh vân', 'Nebula')
  },
  get 'black-hole'() {
    return t('Lỗ đen', 'Black hole')
  },
}

/** Nhãn nguồn gốc dữ liệu (spec §9) hiển thị trong Inspector. */
export const DATA_CLASS_LABEL: Record<DataClass, string> = {
  get observed() {
    return t('Quan sát', 'Observed')
  },
  get derived() {
    return t('Suy ra', 'Derived')
  },
  get simulated() {
    return t('Mô phỏng', 'Simulated')
  },
}
