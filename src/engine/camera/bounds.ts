import { Vector3 } from 'three'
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

const _n = new Vector3()

/**
 * Giữ điểm `position` trong mặt cầu bán kính `maxDistance` quanh gốc toạ độ.
 * Khi chạm biên: đặt lại lên mặt cầu và bỏ thành phần hướng ra ngoài của các vector chuyển động
 * (vận tốc, quãng đường zoom/pan đang chờ) → camera trượt dọc biên thay vì rung qua lại.
 * Trả về true nếu đã phải kẹp.
 */
export function confineToSphere(
  position: Vector3,
  maxDistance: number,
  ...motion: Vector3[]
): boolean {
  const len = position.length()
  if (len <= maxDistance) return false
  _n.copy(position).divideScalar(len)
  position.copy(_n).multiplyScalar(maxDistance)
  for (const v of motion) {
    const outward = v.dot(_n)
    if (outward > 0) v.addScaledVector(_n, -outward)
  }
  return true
}
