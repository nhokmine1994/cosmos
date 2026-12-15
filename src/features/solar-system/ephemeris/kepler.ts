import type { KeplerElements, PlanetOrbit } from '@/types/solarSystem'

export const DEG = Math.PI / 180

/** Giải phương trình Kepler M = E − e·sin E (Newton), M và E theo radian. */
export function solveKepler(M: number, e: number): number {
  // Đưa M về [−π, π] để hội tụ nhanh.
  const m = Math.atan2(Math.sin(M), Math.cos(M))
  let E = e < 0.8 ? m : Math.PI * Math.sign(m || 1)
  for (let k = 0; k < 12; k++) {
    const dE = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E))
    E -= dE
    if (Math.abs(dE) < 1e-12) break
  }
  return E
}

/** Phần tử tại thời điểm T (thế kỷ từ J2000) theo bảng JPL: giá trị J2000 + tốc độ·T. */
export function elementsAt(orbit: PlanetOrbit, T: number): KeplerElements {
  const { j2000: o, perCentury: r } = orbit
  return {
    a: o.a + r.a * T,
    e: o.e + r.e * T,
    i: o.i + r.i * T,
    L: o.L + r.L * T,
    varpi: o.varpi + r.varpi * T,
    node: o.node + r.node * T,
  }
}

/**
 * Toạ độ trong hệ của mặt phẳng tham chiếu (x hướng điểm xuân phân / nút, z vuông góc) từ phần tử
 * Kepler, với độ lệch tâm cận điểm E. Trả về [x, y, z] cùng đơn vị với `a`.
 */
export function positionFromElements(
  a: number,
  e: number,
  iDeg: number,
  nodeDeg: number,
  argPeriDeg: number,
  E: number,
): [number, number, number] {
  // Toạ độ trong mặt phẳng quỹ đạo (x' về cận điểm).
  const xp = a * (Math.cos(E) - e)
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E)
  const w = argPeriDeg * DEG
  const O = nodeDeg * DEG
  const I = iDeg * DEG
  const cw = Math.cos(w)
  const sw = Math.sin(w)
  const cO = Math.cos(O)
  const sO = Math.sin(O)
  const cI = Math.cos(I)
  const sI = Math.sin(I)
  return [
    (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    sw * sI * xp + cw * sI * yp,
  ]
}

/** Vị trí nhật tâm (AU, hoàng đạo J2000) của hành tinh tại T thế kỷ từ J2000. */
export function planetPositionEcliptic(orbit: PlanetOrbit, T: number): [number, number, number] {
  const el = elementsAt(orbit, T)
  const M = (el.L - el.varpi) * DEG
  const E = solveKepler(M, el.e)
  return positionFromElements(el.a, el.e, el.i, el.node, el.varpi - el.node, E)
}

/**
 * Các điểm trên elip quỹ đạo (hoàng đạo J2000, AU) với phần tử tại T — để vẽ đường quỹ đạo.
 * Lấy mẫu đều theo dị thường lệch tâm E (dày hơn ở cận điểm của quỹ đạo dẹt).
 */
export function orbitPathEcliptic(orbit: PlanetOrbit, T: number, segments: number): Float64Array {
  const el = elementsAt(orbit, T)
  const out = new Float64Array(segments * 3)
  for (let k = 0; k < segments; k++) {
    const E = (k / segments) * Math.PI * 2
    out.set(positionFromElements(el.a, el.e, el.i, el.node, el.varpi - el.node, E), k * 3)
  }
  return out
}

/** Kinh độ hoàng đạo (độ, 0–360) của một vector hoàng đạo. */
export function eclipticLongitude([x, y]: readonly number[]): number {
  return (((Math.atan2(y, x) / DEG) % 360) + 360) % 360
}
