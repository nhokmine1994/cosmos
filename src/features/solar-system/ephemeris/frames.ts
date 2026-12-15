import { DEG } from './kepler'

export type Vec3 = [number, number, number]
type Mat3 = readonly [Vec3, Vec3, Vec3]

/** Độ nghiêng hoàng đạo J2000 (độ). */
export const OBLIQUITY_J2000 = 23.4392911

/**
 * Xích đạo J2000 → toạ độ thiên hà (IAU 1958 / Hipparcos). Mỗi hàng là một trục thiên hà
 * (x về tâm thiên hà, y về l = 90°, z về cực Bắc thiên hà) biểu diễn trong hệ xích đạo.
 */
const EQ_TO_GAL: Mat3 = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
]

const mul = (m: Mat3, v: readonly number[]): Vec3 => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
]

/** Hoàng đạo J2000 → xích đạo J2000 (quay quanh trục x một góc ε). */
export function eclipticToEquatorial(v: readonly number[]): Vec3 {
  const c = Math.cos(OBLIQUITY_J2000 * DEG)
  const s = Math.sin(OBLIQUITY_J2000 * DEG)
  return [v[0], c * v[1] - s * v[2], s * v[1] + c * v[2]]
}

/**
 * Thiên hà → trục của cảnh (giống `galacticToScene`): +Y = cực Bắc thiên hà,
 * −Z = hướng tâm thiên hà nhìn từ Mặt Trời, −X = hướng l = 90°.
 */
export function galacticToSceneAxes(g: readonly number[]): Vec3 {
  return [-g[1], g[2], -g[0]]
}

export function equatorialToScene(v: readonly number[]): Vec3 {
  return galacticToSceneAxes(mul(EQ_TO_GAL, v))
}

/** Hoàng đạo J2000 → trục cảnh: hệ Mặt Trời hiện đúng hướng so với dải Ngân Hà. */
export function eclipticToScene(v: readonly number[]): Vec3 {
  return equatorialToScene(eclipticToEquatorial(v))
}

/** Vector đơn vị (trục cảnh) của hướng có xích kinh / xích vĩ (độ). */
export function raDecToScene(raDeg: number, decDeg: number): Vec3 {
  const ra = raDeg * DEG
  const dec = decDeg * DEG
  return equatorialToScene([
    Math.cos(dec) * Math.cos(ra),
    Math.cos(dec) * Math.sin(ra),
    Math.sin(dec),
  ])
}
