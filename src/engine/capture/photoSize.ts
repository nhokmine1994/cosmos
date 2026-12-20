/** Trần số pixel một ảnh: giới hạn canvas của Safari iOS, và 4K gấp đôi đã là quá nặng để nén PNG. */
export const MAX_PHOTO_PIXELS = 4096 * 4096

interface PhotoSizeInput {
  /** Kích thước canvas (CSS px). */
  width: number
  height: number
  /** devicePixelRatio thật của màn hình (không phải mức đã hạ của app). */
  dpr: number
  /** Cạnh lớn nhất GPU vẽ được. */
  maxSide: number
  /** Máy còn dư sức: thử gấp đôi mỗi cạnh. */
  double: boolean
}

/** Tỉ lệ pixel để vẽ ảnh: đúng độ phân giải màn hình, gấp đôi nếu được và còn trong giới hạn. */
export function photoPixelRatio({ width, height, dpr, maxSide, double }: PhotoSizeInput): number {
  const limit = Math.min(
    maxSide / Math.max(width, height, 1),
    Math.sqrt(MAX_PHOTO_PIXELS / Math.max(width * height, 1)),
  )
  const screen = Math.max(dpr, 1)
  if (double && screen * 2 <= limit) return screen * 2
  return Math.min(screen, limit)
}
