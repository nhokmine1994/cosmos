const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/** [độ cao Mặt Trời, cấp sao mờ nhất còn thấy]. */
const LIMITS: readonly (readonly [number, number])[] = [
  [-18, 6.5],
  [-12, 4.9],
  [-6, 1.2],
  [-3, -1.8],
  [0, -3.8],
  [8, -5.5],
]

/** Cấp sao mờ nhất mắt thường còn thấy theo độ sáng nền trời. */
export function limitingMagnitude(sunAlt: number, moonLight: number): number {
  let limit = sunAlt <= LIMITS[0][0] ? LIMITS[0][1] : LIMITS[LIMITS.length - 1][1]
  for (let i = 1; i < LIMITS.length; i++) {
    const [a0, m0] = LIMITS[i - 1]
    const [a1, m1] = LIMITS[i]
    if (sunAlt > a0 && sunAlt <= a1) limit = m0 + ((sunAlt - a0) / (a1 - a0)) * (m1 - m0)
  }
  return limit - 1.2 * moonLight
}

/** Ánh trăng làm sáng nền trời, 0–1. */
export function moonLight(fraction: number, moonAlt: number): number {
  return Math.pow(clamp01(fraction), 1.8) * clamp01((moonAlt + 2) / 25)
}

/**
 * Bán kính hiển thị (radian) của đĩa Mặt Trời / Mặt Trăng. Kích thước thật chỉ cỡ 9 px ở góc nhìn
 * thường nên phóng lên `minPx`; phóng to góc nhìn thì tự về kích thước thật. Khi hai đĩa ở gần nhau
 * (nhật thực) thì dùng kích thước thật, nếu không chúng sẽ che nhau sai.
 */
export function displayRadius(
  trueRad: number,
  radPerPx: number,
  minPx: number,
  separationDeg: number,
): number {
  const k = clamp01((separationDeg - 3) / 5)
  return trueRad + (Math.max(trueRad, minPx * radPerPx) - trueRad) * k
}
