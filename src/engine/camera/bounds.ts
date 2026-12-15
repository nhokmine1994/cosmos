import type { Vector3 } from 'three'
import type { GalaxyBounds } from './cameraConfig'

/**
 * Khoảng cách từ điểm p tới "khối" thiên hà (hình trụ dẹt bán kính R, nửa dày h).
 * Bằng 0 khi ở trong đĩa. Dùng để tốc độ bay / bước zoom tỉ lệ với độ xa:
 * ở xa thì nhanh, lại gần nhánh xoắn thì chậm và tinh.
 */
export function distanceToGalaxy(p: Vector3, g: GalaxyBounds): number {
  const radial = Math.hypot(p.x, p.z)
  const dx = Math.max(radial - g.radius, 0)
  const dy = Math.max(Math.abs(p.y) - g.halfThickness, 0)
  return Math.hypot(dx, dy)
}
