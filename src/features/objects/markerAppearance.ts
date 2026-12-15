import type { CatalogKind } from '@/types/celestial'
import { LY_PER_UNIT } from './coordinates'

/** Hình dạng marker trong shader (khớp `marker.frag.glsl`). */
export const MARKER_SHAPE = {
  star: 0,
  nebula: 1,
  'black-hole': 2,
  /** Vòng chọn quanh đối tượng đang chọn. */
  selection: 3,
  /** Vòng mờ khi rê chuột. */
  hover: 4,
} as const satisfies Record<CatalogKind | 'selection' | 'hover', number>

export interface MarkerInput {
  kind: CatalogKind
  sizeLy: number
  prominence: number
}

export interface MarkerAppearance {
  /** Đường kính marker (CSS px). */
  sizePx: number
  /** Độ đậm 0–1: đối tượng ít nổi bật mờ đi khi nhìn từ xa. */
  alpha: number
}

/** Khoảng cách (đv cảnh) bắt đầu / kết thúc mờ dần theo độ nổi bật. */
const FADE_NEAR = 120
const FADE_FAR = 900

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * Kích thước và độ đậm của marker theo khoảng cách camera.
 * `pxPerUnit` = chiều cao viewport (CSS px) / (2·tan(fov/2)): kích thước ảnh của 1 đv ở khoảng cách 1.
 * Tinh vân có kích thước thật → lớn dần khi lại gần (có sàn và trần); sao / lỗ đen: cỡ cố định.
 */
export function markerAppearance(
  o: MarkerInput,
  distance: number,
  pxPerUnit: number,
  viewportHeightPx: number,
): MarkerAppearance {
  const p = o.prominence
  let sizePx: number
  if (o.kind === 'nebula') {
    const apparent = ((o.sizeLy / LY_PER_UNIT) * pxPerUnit) / Math.max(distance, 1e-4)
    sizePx = Math.min(Math.max(apparent, 12 + 8 * p), viewportHeightPx * 0.6)
  } else if (o.kind === 'black-hole') {
    sizePx = 16 + 6 * p
  } else {
    sizePx = 7 + 7 * p
  }
  const fade = smoothstep(FADE_NEAR, FADE_FAR, distance)
  const alpha = 1 - fade * (1 - (0.25 + 0.5 * p))
  return { sizePx, alpha }
}

/** Bán kính bắt chuột (CSS px): ít nhất 10 px để dễ bấm trên marker nhỏ. */
export function pickRadiusPx(sizePx: number): number {
  return Math.max(sizePx / 2, 10)
}
