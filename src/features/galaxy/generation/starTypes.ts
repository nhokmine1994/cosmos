/** Lớp quang phổ Harvard với màu (sRGB tuyến tính gần đúng) và kích thước tương đối. */
export interface SpectralClass {
  id: 'O' | 'B' | 'A' | 'F' | 'G' | 'K' | 'M'
  color: [number, number, number]
  /** Hệ số kích thước điểm vẽ (sao nóng sáng hơn → to hơn). */
  size: number
}

export const SPECTRAL_CLASSES: readonly SpectralClass[] = [
  { id: 'O', color: [0.45, 0.6, 1.0], size: 2.6 },
  { id: 'B', color: [0.58, 0.72, 1.0], size: 2.0 },
  { id: 'A', color: [0.82, 0.88, 1.0], size: 1.5 },
  { id: 'F', color: [1.0, 0.98, 0.92], size: 1.25 },
  { id: 'G', color: [1.0, 0.88, 0.62], size: 1.1 },
  { id: 'K', color: [1.0, 0.7, 0.4], size: 0.95 },
  { id: 'M', color: [1.0, 0.5, 0.32], size: 0.8 },
]

/**
 * Trọng số chọn lớp theo vùng. Không theo tỉ lệ thật (M chiếm ~75%) mà
 * nhấn các sao sáng để thiên hà nhìn từ xa có màu: nhánh trẻ → xanh, lõi già → vàng đỏ.
 */
export const CLASS_WEIGHTS = {
  bulge: [0, 0.005, 0.03, 0.1, 0.25, 0.37, 0.245],
  arms: [0.03, 0.14, 0.17, 0.17, 0.18, 0.16, 0.15],
  disk: [0.003, 0.03, 0.08, 0.15, 0.24, 0.27, 0.227],
} as const

export type Region = keyof typeof CLASS_WEIGHTS

export function pickClass(region: Region, u: number): SpectralClass {
  const w = CLASS_WEIGHTS[region]
  let acc = 0
  for (let i = 0; i < w.length; i++) {
    acc += w[i]
    if (u < acc) return SPECTRAL_CLASSES[i]
  }
  return SPECTRAL_CLASSES[SPECTRAL_CLASSES.length - 1]
}
