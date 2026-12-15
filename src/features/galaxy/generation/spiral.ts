import type { GalaxyConfig } from './galaxyConfig'

/**
 * Góc của nhánh xoắn logarit tại bán kính r: θ(r) = ln(r / r0) / tan(pitch).
 * Dùng chung cho sao, bụi và tinh vân để chúng bám cùng một nhánh.
 */
export function spiralAngle(r: number, cfg: GalaxyConfig): number {
  const r0 = cfg.bulgeRadius * 0.6
  return Math.log(Math.max(r, r0) / r0) / cfg.armPitch
}

/** Góc gốc của nhánh thứ `arm`. */
export function armOffset(arm: number, cfg: GalaxyConfig): number {
  return (arm / cfg.armCount) * Math.PI * 2
}

/** Nửa độ dày đĩa tại bán kính r: dày ở trong, mỏng dần ra ngoài. */
export function diskHalfThickness(r: number, cfg: GalaxyConfig): number {
  return cfg.diskThickness * (0.45 + 0.55 * Math.exp(-r / (cfg.radius * 0.5)))
}
