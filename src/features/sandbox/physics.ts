/**
 * Mô phỏng hấp dẫn n-body 2D (đơn vị tự nhiên, G = 1). Thuần TypeScript, không phụ thuộc DOM —
 * chạy trong Web Worker và trong unit test.
 *
 * Tích phân leapfrog kick–drift–kick (symplectic, bảo toàn năng lượng tốt khi bước cố định) với
 * lực làm mềm (Plummer softening ε) để hai vật lại quá gần không văng vô hạn.
 */

export const MAX_BODIES = 300

export interface Body {
  x: number
  y: number
  vx: number
  vy: number
  m: number
}

export interface NBodyState {
  n: number
  x: Float64Array
  y: Float64Array
  vx: Float64Array
  vy: Float64Array
  m: Float64Array
  ax: Float64Array
  ay: Float64Array
  /** Thời gian mô phỏng. */
  t: number
  /** Bình phương độ làm mềm ε². */
  soft2: number
}

export function createState(bodies: readonly Body[], softening = 0.01): NBodyState {
  const cap = MAX_BODIES
  const s: NBodyState = {
    n: 0,
    x: new Float64Array(cap),
    y: new Float64Array(cap),
    vx: new Float64Array(cap),
    vy: new Float64Array(cap),
    m: new Float64Array(cap),
    ax: new Float64Array(cap),
    ay: new Float64Array(cap),
    t: 0,
    soft2: softening * softening,
  }
  for (const b of bodies) addBody(s, b)
  computeAccelerations(s)
  return s
}

/** Thêm một vật thể; trả về false khi đã đủ MAX_BODIES hoặc dữ liệu không hợp lệ. */
export function addBody(s: NBodyState, b: Body): boolean {
  if (s.n >= MAX_BODIES) return false
  if (![b.x, b.y, b.vx, b.vy, b.m].every(Number.isFinite) || b.m <= 0) return false
  const i = s.n++
  s.x[i] = b.x
  s.y[i] = b.y
  s.vx[i] = b.vx
  s.vy[i] = b.vy
  s.m[i] = b.m
  computeAccelerations(s)
  return true
}

/** Gia tốc của mọi vật thể (O(n²), tận dụng đối xứng của cặp lực). */
export function computeAccelerations(s: NBodyState): void {
  const { n, x, y, m, ax, ay, soft2 } = s
  ax.fill(0, 0, n)
  ay.fill(0, 0, n)
  for (let i = 0; i < n; i++) {
    const xi = x[i]
    const yi = y[i]
    const mi = m[i]
    let axi = ax[i]
    let ayi = ay[i]
    for (let j = i + 1; j < n; j++) {
      const dx = x[j] - xi
      const dy = y[j] - yi
      const r2 = dx * dx + dy * dy + soft2
      const inv = 1 / (r2 * Math.sqrt(r2))
      const fx = dx * inv
      const fy = dy * inv
      axi += m[j] * fx
      ayi += m[j] * fy
      ax[j] -= mi * fx
      ay[j] -= mi * fy
    }
    ax[i] = axi
    ay[i] = ayi
  }
}

/** Một bước leapfrog KDK (gia tốc đầu bước phải đã được tính — createState/step lo việc đó). */
export function step(s: NBodyState, dt: number): void {
  const { n, x, y, vx, vy, ax, ay } = s
  const h = dt / 2
  for (let i = 0; i < n; i++) {
    vx[i] += ax[i] * h
    vy[i] += ay[i] * h
    x[i] += vx[i] * dt
    y[i] += vy[i] * dt
  }
  computeAccelerations(s)
  for (let i = 0; i < n; i++) {
    vx[i] += ax[i] * h
    vy[i] += ay[i] * h
  }
  s.t += dt
}

/** Tổng năng lượng (động năng + thế năng làm mềm). */
export function totalEnergy(s: NBodyState): number {
  const { n, x, y, vx, vy, m, soft2 } = s
  let kinetic = 0
  let potential = 0
  for (let i = 0; i < n; i++) {
    kinetic += 0.5 * m[i] * (vx[i] * vx[i] + vy[i] * vy[i])
    for (let j = i + 1; j < n; j++) {
      const dx = x[j] - x[i]
      const dy = y[j] - y[i]
      potential -= (m[i] * m[j]) / Math.sqrt(dx * dx + dy * dy + soft2)
    }
  }
  return kinetic + potential
}

/** Tổng động lượng (px, py). */
export function momentum(s: NBodyState): [number, number] {
  let px = 0
  let py = 0
  for (let i = 0; i < s.n; i++) {
    px += s.m[i] * s.vx[i]
    py += s.m[i] * s.vy[i]
  }
  return [px, py]
}

/** Vận tốc quỹ đạo tròn quanh khối lượng M ở khoảng cách r (G = 1). */
export function circularSpeed(M: number, r: number): number {
  return Math.sqrt(M / r)
}

/** Đưa hệ về khung khối tâm (khối tâm đứng yên ở gốc). */
export function toCenterOfMass(bodies: Body[]): Body[] {
  let M = 0
  let cx = 0
  let cy = 0
  let px = 0
  let py = 0
  for (const b of bodies) {
    M += b.m
    cx += b.m * b.x
    cy += b.m * b.y
    px += b.m * b.vx
    py += b.m * b.vy
  }
  if (M <= 0) return bodies
  return bodies.map((b) => ({
    ...b,
    x: b.x - cx / M,
    y: b.y - cy / M,
    vx: b.vx - px / M,
    vy: b.vy - py / M,
  }))
}
