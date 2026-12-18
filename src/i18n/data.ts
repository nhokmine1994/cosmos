import { getLang, pick } from './index'

/** Bản dịch tiếng Anh đi kèm bản ghi dữ liệu tĩnh (JSON). */
export interface EnglishText {
  name?: string
  type?: string
  description?: string
}

const FIELDS = ['name', 'type', 'description'] as const

/**
 * Biến `name` / `type` / `description` của bản ghi thành getter theo ngôn ngữ hiện tại (giữ bản
 * tiếng Việt gốc). Gọi một lần lúc nạp dữ liệu; mọi nơi đọc `entry.name` tự nhận đúng ngôn ngữ.
 */
export function localizeEntry<T extends object>(entry: T, en: EnglishText | undefined): T {
  if (!en) return entry
  for (const f of FIELDS) {
    const vi = (entry as Record<string, unknown>)[f]
    const tr = en[f]
    if (typeof vi !== 'string' || typeof tr !== 'string') continue
    Object.defineProperty(entry, f, {
      get: () => pick(vi, tr),
      enumerable: true,
      configurable: true,
    })
  }
  return entry
}

/** Mọi tên (Việt + Anh) để tìm kiếm được bằng cả hai thứ tiếng. */
export function bilingualAliases(
  aliases: readonly string[],
  en: EnglishText | undefined,
): string[] {
  return en?.name && !aliases.includes(en.name) ? [...aliases, en.name] : [...aliases]
}

const FACT_LABELS: Record<string, string> = {
  'Bán kính': 'Radius',
  'Bán kính Schwarzschild': 'Schwarzschild radius',
  'Bản chất': 'Nature',
  'Cấp sao biểu kiến': 'Apparent magnitude',
  'Cụm sao': 'Star cluster',
  'Khoảng cách tới tâm Ngân Hà': 'Distance to galactic centre',
  'Khối lượng': 'Mass',
  'Kích thước': 'Size',
  'Loại phổ': 'Spectral type',
  'Nhiệt độ bề mặt': 'Surface temperature',
  'Sao trung tâm': 'Central star',
  'Sao xung': 'Pulsar',
  'Sao đồng hành': 'Companion',
  Tuổi: 'Age',
  'Độ sáng': 'Luminosity',
  'Ảnh chụp': 'Imaged',
  'Chu kỳ tự quay': 'Rotation period',
  'Độ nghiêng trục': 'Axial tilt',
  'Chu kỳ quỹ đạo': 'Orbital period',
  'Cấp sao G (Gaia)': 'Gaia G magnitude',
  'Màu BP−RP': 'BP−RP colour',
  'Thị sai': 'Parallax',
  'Mã Gaia DR3': 'Gaia DR3 ID',
  'Nhiệt độ ước tính': 'Estimated temperature',
}

const VALUE_PHRASES: [RegExp, string][] = [
  [/năm ánh sáng/g, 'light-years'],
  [/triệu km/g, 'million km'],
  [/triệu M☉/g, 'million M☉'],
  [/tỉ năm/g, 'billion years'],
  [/vòng\/giây/g, 'rotations/s'],
  [/\(ngược chiều\)/g, '(retrograde)'],
  [/ngày/g, 'days'],
  [/(\d) giờ (\d+) phút/g, '$1 h $2 min'],
  [/giờ/g, 'h'],
  [/phút/g, 'min'],
  [/Bụi và khí lạnh che ánh sáng phía sau/g, 'Cold dust and gas blocking the light behind'],
  [/Cụm Trapezium/g, 'Trapezium Cluster'],
]

/**
 * Số kiểu Việt → kiểu Anh: "26.700" → "26,700", "0,0553" → "0.0553". Dấu chấm theo sau đúng 3
 * chữ số (phần nguyên khác 0) là phân tách nghìn; còn lại là dấu thập phân.
 */
export function englishNumbers(value: string): string {
  return value.replace(/\d+(?:[.,]\d+)+/g, (num) => {
    const parts = num.split(/([.,])/)
    let out = parts[0]
    for (let i = 1; i < parts.length; i += 2) {
      const sep = parts[i]
      const digits = parts[i + 1]
      const thousands = sep === '.' ? digits.length === 3 && parts[0] !== '0' : false
      out += (sep === ',' ? '.' : thousands ? ',' : '.') + digits
    }
    return out
  })
}

export function factLabel(label: string): string {
  return getLang() === 'en' ? (FACT_LABELS[label] ?? label) : label
}

export function factValue(value: string): string {
  if (getLang() !== 'en') return value
  let v = englishNumbers(value)
  for (const [re, en] of VALUE_PHRASES) v = v.replace(re, en)
  return v
}
