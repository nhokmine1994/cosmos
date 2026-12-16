/** Đối tượng người dùng tự tạo trong Creation Studio (spec §4.4). */

export type Vec3 = [number, number, number]

/** Kiểu bề mặt hành tinh tự tạo: chọn texture thủ tục (tô theo màu người dùng chọn). */
export type SurfaceType = 'rocky' | 'desert' | 'ocean' | 'ice' | 'lava' | 'gas'

/** Quỹ đạo quanh sao chủ (mặt phẳng tham chiếu = hoàng đạo của cảnh hệ). */
export interface CreatedOrbit {
  /** Bán trục lớn (AU). */
  aAu: number
  /** Độ lệch tâm 0–0,9. */
  e: number
  /** Độ nghiêng (độ). */
  iDeg: number
  /** Kinh độ trung bình tại J2000 (độ): vị trí trên quỹ đạo. */
  phaseDeg: number
  /** Kinh độ nút lên (độ). */
  nodeDeg: number
}

export interface CreatedPlanet {
  kind: 'planet'
  id: string
  name: string
  /** 'sun' hoặc id của một ngôi sao tự tạo. */
  hostId: string
  /** Bán kính theo bán kính Trái Đất. */
  radiusEarth: number
  color: string
  surface: SurfaceType
  atmosphere: boolean
  atmosphereColor: string
  rings: boolean
  /** Số vệ tinh (sinh tự động). */
  moons: number
  /** Chu kỳ tự quay (giờ); âm = quay ngược. */
  dayHours: number
  orbit: CreatedOrbit
  createdAt: number
}

export interface CreatedStar {
  kind: 'star'
  id: string
  name: string
  /** Vị trí trong cảnh thiên hà (đơn vị 100 ly). */
  position: Vec3
  /** Bán kính theo bán kính Mặt Trời. */
  radiusSolar: number
  color: string
  /** Độ sáng theo độ sáng Mặt Trời. */
  luminosity: number
  /** Hiệu ứng phát sáng (quầng) 0–1. */
  glow: number
  createdAt: number
}

export type CreatedObject = CreatedStar | CreatedPlanet
