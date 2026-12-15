/** Các tầng quan sát, từ toàn thiên hà xuống hệ Mặt Trời. */
export type ViewMode = 'galaxy' | 'stellar-neighborhood' | 'solar-system'

/** Chế độ camera: bay tự do hoặc quay quanh tâm thiên hà. */
export type CameraMode = 'free' | 'orbit'

export type CelestialKind = 'galaxy' | 'arm' | 'nebula' | 'cluster' | 'star' | 'planet' | 'moon'

/** Tham chiếu tới một đối tượng đang được chọn (dữ liệu chi tiết nằm ở src/data). */
export interface SelectedObject {
  id: string
  kind: CelestialKind
}

export type QualityLevel = 'low' | 'medium' | 'high'

export interface AppSettings {
  quality: QualityLevel
  showLabels: boolean
  showOrbits: boolean
  showGrid: boolean
  /** Hệ số tốc độ mô phỏng thời gian (1 = thời gian thực). */
  timeScale: number
  reducedMotion: boolean
  /** Tự hạ độ phân giải/chi tiết khi FPS tụt dưới ~55. */
  adaptiveQuality: boolean
}
