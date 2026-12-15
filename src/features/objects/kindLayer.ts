import type { LayerId } from '@/types/app'
import type { CatalogKind } from '@/types/celestial'

/** Lớp hiển thị điều khiển từng loại đối tượng. */
export const KIND_LAYER: Record<CatalogKind, LayerId> = {
  star: 'stars',
  nebula: 'nebulae',
  'black-hole': 'blackHoles',
}
