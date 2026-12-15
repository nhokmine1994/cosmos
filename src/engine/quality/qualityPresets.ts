import type { BloomSettings } from '../rendering/bloom/BloomEffect'

export interface QualityPreset {
  /** Nhân với devicePixelRatio (đã giới hạn) trước bậc thích ứng. */
  resolutionScale: number
  /** null = tắt bloom (không thêm pass nào). */
  bloom: BloomSettings | null
}

const BLOOM_BASE = { threshold: 0.72, knee: 0.2, intensity: 0.4 } as const

/**
 * Bộ cài đặt chất lượng người dùng chọn (Thấp / Trung bình / Cao). Số sao theo mức nằm ở
 * `features/galaxy` (STAR_COUNT_BY_QUALITY) vì đó là dữ liệu của thiên hà.
 * Chất lượng thích ứng chạy chồng lên: độ phân giải nhân thêm bậc của nó; ở bậc "reduced"
 * bloom tắt.
 */
export const QUALITY_PRESETS = {
  low: { resolutionScale: 0.75, bloom: null },
  medium: { resolutionScale: 0.9, bloom: { ...BLOOM_BASE, startScale: 0.25, levels: 4 } },
  high: { resolutionScale: 1, bloom: { ...BLOOM_BASE, startScale: 0.25, levels: 5 } },
} as const satisfies Record<'low' | 'medium' | 'high', QualityPreset>
