import type { CatalogFact, DataClass } from './celestial'

/** Bộ phần tử Kepler (hoàng đạo J2000): a (AU), e, i, L, ϖ (kinh độ cận điểm), Ω (độ). */
export interface KeplerElements {
  a: number
  e: number
  i: number
  L: number
  varpi: number
  node: number
}

export interface PlanetOrbit {
  j2000: KeplerElements
  /** Tốc độ thay đổi mỗi thế kỷ Julius. */
  perCentury: KeplerElements
}

/** Hướng trục quay (IAU): cực Bắc theo xích kinh / xích vĩ (độ) và kinh tuyến gốc W = w0 + wPerDay·d. */
export interface BodyRotation {
  poleRA: number
  poleDec: number
  w0: number
  wPerDay: number
}

export interface SunEntry {
  id: 'sun'
  name: string
  radiusKm: number
  color: string
  rotation: BodyRotation
  en?: { name?: string }
}

export interface PlanetEntry {
  id: string
  name: string
  aliases: string[]
  type: string
  radiusKm: number
  color: string
  /** Khoá bộ sinh texture thủ tục. */
  texture: string
  atmosphere?: boolean
  rings?: { innerKm: number; outerKm: number }
  rotation: BodyRotation
  orbit: PlanetOrbit
  description: string
  facts: CatalogFact[]
  en?: { name?: string; type?: string; description?: string }
}

/** Quỹ đạo vệ tinh: phần tử trung bình quanh hành tinh mẹ. */
export interface MoonOrbit {
  /** 'ecliptic' = phần tử theo hoàng đạo; 'parentEquator' = theo mặt phẳng xích đạo hành tinh mẹ. */
  frame: 'ecliptic' | 'parentEquator'
  aKm: number
  e: number
  i: number
  /** Kinh độ trung bình tại J2000 (độ) và tốc độ (độ/ngày). */
  L0: number
  ratePerDay: number
  node: number
  nodeRatePerDay: number
  varpi: number
  varpiRatePerDay: number
  /** Nguồn gốc của vị trí trên quỹ đạo. */
  phaseClass: DataClass
}

export interface MoonEntry {
  id: string
  name: string
  aliases: string[]
  parent: string
  radiusKm: number
  color: string
  orbit: MoonOrbit
  description: string
  en?: { name?: string; description?: string }
}

export interface SolarSystemData {
  version: number
  note: string
  validFromYear: number
  validToYear: number
  sun: SunEntry
  planets: PlanetEntry[]
  moons: MoonEntry[]
}
