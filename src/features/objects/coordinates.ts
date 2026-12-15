import type { GalacticCoordinates } from '@/types/celestial'

/** 1 đơn vị cảnh = 100 năm ánh sáng (xem features/galaxy/galaxyConfig). */
export const LY_PER_UNIT = 100

/**
 * Vị trí Mặt Trời trong cảnh: cách tâm R₀ ≈ 26.670 ly (GRAVITY 2019: 8,178 kpc) trên trục +Z,
 * cao hơn mặt phẳng đĩa ~20 ly. Đĩa thiên hà nằm trên mặt XZ, +Y là cực Bắc thiên hà.
 */
export const SUN_POSITION: [number, number, number] = [0, 0.2, 266.7]

const DEG = Math.PI / 180

/**
 * Toạ độ thiên hà nhật tâm (l, b, khoảng cách) → toạ độ cảnh.
 * Hệ thiên hà: x hướng về tâm (l = 0), y theo l = 90°, z về cực Bắc. Với Mặt Trời trên +Z và
 * +Y là Bắc: x → (0, 0, −1), z → (0, 1, 0), y = z × x → (−1, 0, 0).
 */
export function galacticToScene(g: GalacticCoordinates): [number, number, number] {
  const r = g.distanceLy / LY_PER_UNIT
  const cb = Math.cos(g.b * DEG)
  return [
    SUN_POSITION[0] - r * cb * Math.sin(g.l * DEG),
    SUN_POSITION[1] + r * Math.sin(g.b * DEG),
    SUN_POSITION[2] - r * cb * Math.cos(g.l * DEG),
  ]
}

export function distanceLy(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * LY_PER_UNIT
}
