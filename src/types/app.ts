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

/** Lớp hiển thị bật/tắt được (spec §5.4). */
export interface LayerVisibility {
  /** Sao: trường sao thiên hà, sao nền và sao trong danh mục. */
  stars: boolean
  nebulae: boolean
  blackHoles: boolean
  labels: boolean
  /** Lưới toạ độ trên mặt phẳng thiên hà. */
  grid: boolean
  /** Quỹ đạo (từ Phase 4). */
  orbits: boolean
}

export type LayerId = keyof LayerVisibility

/** Thang kích thước hành tinh: phóng đại để nhìn thấy, hoặc đúng tỉ lệ thật. */
export type SizeScale = 'exaggerated' | 'true'

export interface AppSettings {
  quality: QualityLevel
  layers: LayerVisibility
  /** Tốc độ mô phỏng: giây mô phỏng mỗi giây thực (1 = thời gian thực). */
  timeScale: number
  sizeScale: SizeScale
  reducedMotion: boolean
  /** Tự hạ độ phân giải/chi tiết khi FPS tụt dưới ~55. */
  adaptiveQuality: boolean
}
