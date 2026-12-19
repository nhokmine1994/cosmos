import data from '@/data/exoplanets.json'
import { getCatalogObject } from '@/features/objects/catalog'
import { galacticToScene } from '@/features/objects/coordinates'
import { colorFromTeff, colorHex, getGaiaStar } from '@/features/nearby-stars/model'
import { pick } from '@/i18n'
import { lookOf, type PlanetLook } from './look'

type Vec3 = [number, number, number]

/** Hành tinh như ghi trong src/data/exoplanets.json (NASA Exoplanet Archive); null = Archive không có. */
export interface ExoPlanetData {
  letter: string
  archiveName: string
  year: number
  method: string
  periodDays: number
  aAu: number
  e: number | null
  radiusEarth: number
  /** true = Archive ước tính bán kính từ khối lượng (không đo trực tiếp). */
  radiusEstimated: boolean
  massEarth: number | null
  /** 'msini' = khối lượng tối thiểu; 'estimate' = ước tính từ bán kính. */
  massKind: 'mass' | 'msini' | 'estimate'
  /** Ngày Julius lúc hành tinh đi qua giữa sao và Trái Đất. */
  conjunctionJd: number | null
  /** Nhiệt độ đo từ ánh sáng của chính hành tinh (chỉ hành tinh chụp trực tiếp). */
  ownTempK: number | null
  disputed: boolean
}

export interface ExoPlanet extends ExoPlanetData {
  id: string
  name: string
  hostId: string
  look: PlanetLook
  /** Nhiệt độ cân bằng (K), không tính khí quyển và phản xạ. */
  equilibriumK: number
  /** Ánh sáng nhận được so với Trái Đất. */
  insolation: number
}

export interface ExoSystem {
  /** Mã sao chủ: sao đã có trong danh mục / Gaia dùng lại mã cũ. */
  id: string
  /** Sao chưa có ở nơi khác trong app (cần marker, nhãn, điểm sáng riêng). */
  standalone: boolean
  key: string
  name: string
  archiveName: string
  nameEn?: string
  position: Vec3
  distanceLy: number
  starCount: number
  color: string
  star: {
    spectralType: string | null
    teffK: number
    radiusSolar: number
    massSolar: number
    luminositySolar: number
  }
  /** Bài báo dùng cho a và chu kỳ, khi không lấy từ bảng gộp. */
  orbitRef?: string
  /** Bán trục lớn tính lại từ chu kỳ và khối lượng sao (số trong bảng gộp lệch nhau). */
  aFromPeriod?: boolean
  planets: readonly ExoPlanet[]
}

interface SystemData extends Omit<
  ExoSystem,
  'id' | 'standalone' | 'position' | 'color' | 'planets'
> {
  planetPrefix: string
  objectId?: string
  l: number
  b: number
  planets: ExoPlanetData[]
}

export const EXO_ID_PREFIX = 'exo-'

/** Nhiệt độ cân bằng ở 1 AU quanh sao 1 L☉, hành tinh đen tuyệt đối toả nhiệt đều (K). */
const T_EQ_1AU = 278.3

function buildSystem(s: SystemData): ExoSystem {
  const id = s.objectId ?? EXO_ID_PREFIX + s.key
  const known = s.objectId ? (getCatalogObject(id) ?? getGaiaStar(id)) : undefined
  if (s.objectId && !known) throw new Error(`exoplanets.json: không có thiên thể ${id}`)
  const { planetPrefix, planets, l, b, ...rest } = s
  const system: ExoSystem = {
    ...rest,
    id,
    standalone: !known,
    // Trùng đúng vị trí marker đã có.
    position: known?.position ?? galacticToScene({ l, b, distanceLy: s.distanceLy }),
    color: colorHex(colorFromTeff(s.star.teffK)),
    planets: planets.map((p) => {
      const insolation = s.star.luminositySolar / (p.aAu * p.aAu)
      const equilibriumK = T_EQ_1AU * Math.pow(insolation, 0.25)
      const planetId = `${EXO_ID_PREFIX}${s.key}-${p.letter}`
      return {
        ...p,
        id: planetId,
        name: `${planetPrefix} ${p.letter}`,
        hostId: id,
        insolation,
        equilibriumK,
        look: lookOf(planetId, p.radiusEarth, p.ownTempK ?? equilibriumK),
      }
    }),
  }
  Object.defineProperty(system, 'name', { get: () => pick(s.name, s.nameEn), enumerable: true })
  return system
}

/** Các hệ hành tinh có thật (chỉ đọc), xếp từ gần tới xa. */
export const EXO_SYSTEMS: readonly ExoSystem[] = (data.systems as SystemData[])
  .map(buildSystem)
  .sort((a, b) => a.distanceLy - b.distanceLy)

const systemById = new Map(EXO_SYSTEMS.map((s) => [s.id, s]))
const planetById = new Map(EXO_SYSTEMS.flatMap((s) => s.planets.map((p) => [p.id, p] as const)))

export const getExoSystem = (id: string): ExoSystem | undefined => systemById.get(id)
export const getExoPlanet = (id: string): ExoPlanet | undefined => planetById.get(id)

/** Sao chủ của một thiên thể thuộc các hệ này; null = không thuộc. */
export function exoHostOf(id: string): string | null {
  return systemById.has(id) ? id : (planetById.get(id)?.hostId ?? null)
}

/** Sao chỉ có ở đây (không nằm trong danh mục gốc hay danh sách sao Gaia). */
export const STANDALONE_EXO_STARS = EXO_SYSTEMS.filter((s) => s.standalone)
