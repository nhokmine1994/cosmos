/**
 * Nguồn gốc dữ liệu (spec §9):
 * - observed: đo trực tiếp (cấp sao biểu kiến, phổ, khoảng cách thị sai…);
 * - derived: tính ra từ số đo (vị trí 3D trong cảnh, độ sáng tuyệt đối…);
 * - simulated: mô phỏng / giả định (sao sinh thủ tục của thiên hà).
 */
export type DataClass = 'observed' | 'derived' | 'simulated'

export type CatalogKind = 'star' | 'nebula' | 'black-hole'

/** Một thông số hiển thị trong Inspector, kèm nguồn gốc. */
export interface CatalogFact {
  label: string
  value: string
  class: DataClass
}

/** Toạ độ thiên hà nhìn từ Mặt Trời (độ, độ, năm ánh sáng). */
export interface GalacticCoordinates {
  l: number
  b: number
  distanceLy: number
}

/** Một bản ghi trong file JSON (dữ liệu tĩnh). */
export interface CatalogEntry {
  id: string
  name: string
  /** Tên khác để tìm kiếm (tiếng Việt, mã danh mục…). */
  aliases: string[]
  kind: CatalogKind
  /** Phân loại hiển thị, vd. "Sao lùn vàng", "Tinh vân phát xạ". */
  type: string
  /** Nguồn gốc của bản ghi nói chung (vị trí trong cảnh luôn là derived). */
  dataClass: DataClass
  /** null = chính Mặt Trời (gốc hệ toạ độ nhật tâm). */
  galactic: GalacticCoordinates | null
  /** Màu hiển thị (hex), vd. theo nhiệt độ sao. */
  color: string
  /** Kích thước thật (năm ánh sáng) cho tinh vân; sao/lỗ đen: 0. */
  sizeLy: number
  /** Độ nổi bật để ưu tiên nhãn / gợi ý (0–1). */
  prominence: number
  description: string
  facts: CatalogFact[]
  /** Bản tiếng Anh của tên / loại / mô tả (Phase 8). */
  en?: { name?: string; type?: string; description?: string }
}

/** Bản ghi đã tính vị trí trong cảnh (đơn vị cảnh = 100 năm ánh sáng). */
export interface CatalogObject extends CatalogEntry {
  position: [number, number, number]
  /** Khoảng cách tới Mặt Trời (năm ánh sáng). */
  distanceFromSunLy: number
  /** Khoảng cách tới tâm thiên hà (năm ánh sáng). */
  distanceFromCenterLy: number
}
