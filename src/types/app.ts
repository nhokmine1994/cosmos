/** Các tầng quan sát, từ toàn thiên hà xuống hệ Mặt Trời. */
export type ViewMode = 'galaxy' | 'stellar-neighborhood' | 'solar-system'

/** Chế độ camera (spec §4.1): bay tự do, xoay quanh, theo dõi, nhìn từ trên, nhìn ngang, cinematic. */
export type CameraMode = 'orbit' | 'free' | 'follow' | 'top' | 'side' | 'cinematic'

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
  /** Sao lân cận thật từ Gaia DR3 quanh Mặt Trời (Phase 8). */
  nearbyStars: boolean
  /** Sao có hành tinh thật ngoài Hệ Mặt Trời (NASA Exoplanet Archive). */
  exoplanets: boolean
}

export type LayerId = keyof LayerVisibility

/** Thang kích thước hành tinh: phóng đại để nhìn thấy, hoặc đúng tỉ lệ thật. */
export type SizeScale = 'exaggerated' | 'true'

/** Nhóm hiệu ứng hình ảnh bật/tắt được (spec §6.3). */
export interface EffectSettings {
  /** Bloom hậu kỳ quanh sao sáng, lõi thiên hà và sao chủ. */
  bloom: boolean
  /** Cường độ Bloom tương đối (0–1.5; 1 = chuẩn theo mức chất lượng). */
  bloomIntensity: number
  /** Quầng sáng khuếch tán thiên hà + hào quang sao chủ trong hệ. */
  starGlow: boolean
  /** Dải bụi tối dọc các nhánh xoắn ốc. */
  cosmicDust: boolean
  /** Viền khí quyển tán xạ (Fresnel) quanh hành tinh có khí quyển. */
  atmosphereGlow: boolean
}

export interface AppSettings {
  quality: QualityLevel
  layers: LayerVisibility
  effects: EffectSettings
  /** Tốc độ mô phỏng: giây mô phỏng mỗi giây thực (1 = thời gian thực). */
  timeScale: number
  sizeScale: SizeScale
  reducedMotion: boolean
  /** Tự hạ độ phân giải/chi tiết khi FPS tụt dưới ~55. */
  adaptiveQuality: boolean
  /** Tải ảnh vệ tinh và địa hình khi xuống gần Trái Đất (gọi mạng ngoài). */
  earthDetail: boolean
  /** Ngôn ngữ giao diện. */
  language: 'vi' | 'en'
  /** Phím tắt đã đổi: id hành động → KeyboardEvent.code (chỉ lưu phần khác mặc định). */
  keyBindings: Record<string, string>
}
