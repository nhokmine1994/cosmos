import data from '@/data/solar-system.json'
import type { BodyRotation, MoonEntry, PlanetEntry, SolarSystemData } from '@/types/solarSystem'
import { eclipticToScene, raDecToScene, type Vec3 } from '../ephemeris/frames'
import { DEG, planetPositionEcliptic } from '../ephemeris/kepler'
import { centuriesSinceJ2000, daysSinceJ2000 } from '../ephemeris/time'
import { KM_PER_AU, moonOffset } from './moons'
import { bilingualAliases, localizeEntry } from '@/i18n/data'
import {
  EXAGGERATED_SUN_RADIUS_AU,
  exaggeratedMoonDistanceFactor,
  exaggeratedPlanetRadius,
  logLerp,
} from './sizeScale'

export const SOLAR_SYSTEM = data as SolarSystemData

/** Tỉ lệ khối lượng Mặt Trăng / (Trái Đất + Mặt Trăng): Trái Đất lệch khỏi khối tâm. */
const MOON_MASS_FRACTION = 0.0121505

export type BodyKind = 'sun' | 'planet' | 'moon'

/** Một thiên thể của hệ (dữ liệu tĩnh + đại lượng suy ra không đổi theo thời gian). */
export interface SystemBody {
  id: string
  name: string
  kind: BodyKind
  /** Chỉ số hành tinh mẹ trong `BODIES` (vệ tinh). */
  parentIndex: number
  radiusAu: number
  /** Bán kính hiển thị ở thang phóng đại. */
  exaggeratedRadiusAu: number
  color: string
  /** Cực Bắc (vector đơn vị, trục cảnh). */
  pole: Vec3
  rotation: BodyRotation
  planet?: PlanetEntry
  moon?: MoonEntry
  /** Đối tượng tự tạo (Creation Studio): màu tô texture, màu khí quyển, quầng sao, độ sáng. */
  created?: {
    /** Đối tượng gốc (so tham chiếu để biết có đổi không). */
    source: object
    tint: string
    atmosphereColor?: string
    glow?: number
    luminosity?: number
    /** Sao chủ: ánh sáng chiếu hành tinh pha trắng bao nhiêu (0–1, mặc định 0,5). */
    lightWhiteness?: number
  }
}

function buildBodies(): SystemBody[] {
  const sun = SOLAR_SYSTEM.sun
  // Tên / loại / mô tả theo ngôn ngữ (getter) + tên tiếng Anh vào aliases để tìm kiếm.
  for (const e of [...SOLAR_SYSTEM.planets, ...SOLAR_SYSTEM.moons]) {
    e.aliases = bilingualAliases(e.aliases, e.en)
    localizeEntry(e, e.en)
  }
  const bodies: SystemBody[] = [
    {
      id: 'sun',
      name: sun.name,
      kind: 'sun',
      parentIndex: -1,
      radiusAu: sun.radiusKm / KM_PER_AU,
      exaggeratedRadiusAu: EXAGGERATED_SUN_RADIUS_AU,
      color: sun.color,
      pole: raDecToScene(sun.rotation.poleRA, sun.rotation.poleDec),
      rotation: sun.rotation,
    },
  ]
  for (const p of SOLAR_SYSTEM.planets) {
    bodies.push({
      id: p.id,
      name: p.name,
      kind: 'planet',
      parentIndex: -1,
      radiusAu: p.radiusKm / KM_PER_AU,
      exaggeratedRadiusAu: exaggeratedPlanetRadius(p.radiusKm),
      color: p.color,
      pole: raDecToScene(p.rotation.poleRA, p.rotation.poleDec),
      rotation: p.rotation,
      planet: p,
    })
  }
  for (const m of SOLAR_SYSTEM.moons) {
    const parentIndex = bodies.findIndex((b) => b.id === m.parent)
    const parent = bodies[parentIndex]
    // Cùng hệ số phóng đại với hành tinh mẹ → tỉ lệ kích thước vệ tinh / hành tinh giữ đúng.
    const scale = parent.exaggeratedRadiusAu / parent.radiusAu
    const radiusAu = m.radiusKm / KM_PER_AU
    bodies.push({
      id: m.id,
      name: m.name,
      kind: 'moon',
      parentIndex,
      radiusAu,
      exaggeratedRadiusAu: radiusAu * scale,
      color: m.color,
      pole: parent.pole,
      rotation: parent.rotation,
      moon: m,
    })
  }
  localizeEntry(bodies[0], sun.en)
  for (const b of bodies) {
    const entry = b.planet ?? b.moon
    if (entry) Object.defineProperty(b, 'name', { get: () => entry.name, enumerable: true })
  }
  return bodies
}

/** Mặt Trời, 8 hành tinh, rồi các vệ tinh (hành tinh mẹ luôn đứng trước vệ tinh). */
export const BODIES: readonly SystemBody[] = buildBodies()
export const BODY_INDEX = new Map(BODIES.map((b, i) => [b.id, i]))

/**
 * Một hệ sao để vẽ / tính vị trí: sao chủ luôn ở chỉ số 0 (gốc toạ độ), hành tinh mẹ đứng trước
 * vệ tinh. Hệ Mặt Trời gốc = `SOLAR_MODEL`; có đối tượng tự tạo thì dựng mô hình mới.
 */
export interface SystemModel {
  hostId: string
  bodies: readonly SystemBody[]
  index: ReadonlyMap<string, number>
}

export const SOLAR_MODEL: SystemModel = { hostId: 'sun', bodies: BODIES, index: BODY_INDEX }

/** Trạng thái của cả hệ tại một thời điểm, mảng phẳng float64 [x, y, z] theo thứ tự `BODIES`. */
export interface SystemState {
  /** Vị trí thật (AU, trục cảnh, gốc = Mặt Trời). */
  truePositions: Float64Array
  /** Vị trí hiển thị theo thang kích thước hiện tại. */
  positions: Float64Array
  /** Bán kính hiển thị (AU). */
  radii: Float64Array
  /** Góc kinh tuyến gốc W (radian). */
  spin: Float64Array
}

export function createSystemState(n = BODIES.length): SystemState {
  return {
    truePositions: new Float64Array(n * 3),
    positions: new Float64Array(n * 3),
    radii: new Float64Array(n),
    spin: new Float64Array(n),
  }
}

/**
 * Tính vị trí mọi thiên thể tại thời điểm `ms` (epoch ms, UTC). Thuần, chạy trong < 0,1 ms →
 * nhảy tới ngày bất kỳ là có kết quả ngay.
 * `exaggeration`: 0 = thang thật, 1 = thang phóng đại (giữa = đang chuyển, nội suy logarit).
 */
export function computeSystemState(
  ms: number,
  exaggeration: number,
  out: SystemState,
  model: SystemModel = SOLAR_MODEL,
) {
  const bodies = model.bodies
  const T = centuriesSinceJ2000(ms)
  const d = daysSinceJ2000(ms)
  const { truePositions: tp, positions: pos, radii, spin } = out
  const offsets = new Map<number, Vec3>()

  bodies.forEach((b, i) => {
    radii[i] = logLerp(b.radiusAu, b.exaggeratedRadiusAu, exaggeration)
    spin[i] = (((b.rotation.w0 + b.rotation.wPerDay * d) % 360) * DEG) as number
    if (b.kind === 'sun') {
      tp.set([0, 0, 0], i * 3)
    } else if (b.kind === 'planet') {
      tp.set(eclipticToScene(planetPositionEcliptic(b.planet!.orbit, T)), i * 3)
    } else {
      const parent = bodies[b.parentIndex]
      const off = moonOffset(b.moon!.orbit, d, parent.pole)
      offsets.set(i, off)
      for (let k = 0; k < 3; k++) tp[i * 3 + k] = tp[b.parentIndex * 3 + k] + off[k]
      if (parent.id === 'earth') {
        // Bảng JPL cho khối tâm Trái Đất – Mặt Trăng: dời Trái Đất ngược phía Mặt Trăng.
        for (let k = 0; k < 3; k++) tp[b.parentIndex * 3 + k] -= off[k] * MOON_MASS_FRACTION
        for (let k = 0; k < 3; k++) tp[i * 3 + k] -= off[k] * MOON_MASS_FRACTION
      }
    }
  })

  bodies.forEach((b, i) => {
    const off = offsets.get(i)
    if (!off) {
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = tp[i * 3 + k]
      return
    }
    const parent = bodies[b.parentIndex]
    const r = moonDisplayFactor(b, parent, Math.hypot(off[0], off[1], off[2]), exaggeration)
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = tp[b.parentIndex * 3 + k] + off[k] * r
  })
}

/**
 * Hệ số nhân khoảng cách vệ tinh – hành tinh mẹ để ra khoảng cách hiển thị (1 ở thang thật).
 * Giữ biến thiên do quỹ đạo dẹt (r / a), nén khoảng cách trung bình theo `exaggeratedMoonDistanceFactor`.
 */
export function moonDisplayFactor(
  moon: SystemBody,
  parent: SystemBody,
  trueDistance: number,
  exaggeration: number,
) {
  if (exaggeration <= 0) return 1
  const a = moon.moon!.orbit.aKm / KM_PER_AU
  const shown =
    parent.exaggeratedRadiusAu *
    exaggeratedMoonDistanceFactor(a / parent.radiusAu) *
    (trueDistance / a)
  return logLerp(trueDistance, shown, exaggeration) / trueDistance
}

/** Vị trí thật (AU) của một thiên thể tại `ms` — tiện cho kiểm thử và Inspector. */
export function bodyPositionAt(id: string, ms: number): Vec3 {
  const s = createSystemState()
  computeSystemState(ms, 0, s)
  const i = BODY_INDEX.get(id)!
  return [s.truePositions[i * 3], s.truePositions[i * 3 + 1], s.truePositions[i * 3 + 2]]
}
