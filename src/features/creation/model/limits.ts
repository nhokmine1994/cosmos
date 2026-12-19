import type { SurfaceType } from '@/types/creation'
import { t } from '@/i18n'

/** Giới hạn thông số (form, kiểm tra file nhập, kẹp giá trị). */
export const LIMITS = {
  nameMax: 40,
  radiusEarth: [0.1, 25],
  radiusSolar: [0.1, 30],
  luminosity: [0.001, 10_000],
  glow: [0, 1],
  moons: [0, 4],
  /** |chu kỳ tự quay| (giờ). */
  dayHours: [2, 5_000],
  aAu: [0.05, 200],
  e: [0, 0.9],
  iDeg: [0, 90],
  angleDeg: [0, 360],
  planetCount: [0, 8],
  /** Khoảng cách đặt sao tính từ camera (ly). */
  placeLy: [2, 100_000],
} as const satisfies Record<string, readonly [number, number] | number>

/** Số sao tự tạo tối đa / hành tinh tối đa quanh một sao chủ (giữ cảnh nhẹ). */
export const MAX_STARS = 30
export const MAX_PLANETS_PER_HOST = 16

/** Sao tự tạo cách Mặt Trời / sao tự tạo khác tối thiểu (đv cảnh = 1,5 ly), > 2 lần ngưỡng ra khỏi hệ. */
export const MIN_STAR_SEPARATION_UNITS = 0.015

/** Vùng đặt sao: trong đĩa thiên hà (bán kính, nửa bề dày — đv cảnh). */
export const PLACEMENT_BOUNDS = { radius: 500, halfThickness: 10.5 }

export const SURFACES: readonly SurfaceType[] = ['rocky', 'desert', 'ocean', 'ice', 'lava', 'gas']

export const SURFACE_LABEL: Record<SurfaceType, string> = {
  get rocky() {
    return t('Đá', 'Rocky')
  },
  get desert() {
    return t('Sa mạc', 'Desert')
  },
  get ocean() {
    return t('Đại dương', 'Ocean')
  },
  get ice() {
    return t('Băng', 'Ice')
  },
  get lava() {
    return t('Dung nham', 'Lava')
  },
  get gas() {
    return t('Khí khổng lồ', 'Gas giant')
  },
}

/** Màu gợi ý theo bề mặt (khi đổi bề mặt mà người dùng chưa tự chọn màu). */
export const SURFACE_COLOR: Record<SurfaceType, string> = {
  rocky: '#b8a99a',
  desert: '#d9a066',
  ocean: '#4f86d9',
  ice: '#cfe6f2',
  lava: '#e0683a',
  gas: '#d8b47c',
}

/** Màu sao theo lớp phổ (O → M) để chọn nhanh. */
export const STAR_COLOR_PRESETS: readonly { label: string; color: string }[] = [
  { label: 'O', color: '#9bb0ff' },
  { label: 'B', color: '#aabfff' },
  { label: 'A', color: '#cad7ff' },
  { label: 'F', color: '#f8f7ff' },
  { label: 'G', color: '#fff4ea' },
  { label: 'K', color: '#ffd2a1' },
  { label: 'M', color: '#ffb46b' },
]

export const clamp = (v: number, [lo, hi]: readonly [number, number]) =>
  Math.min(hi, Math.max(lo, v))
