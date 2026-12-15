import { create } from 'zustand'
import { QUALITY_STEPS, type QualityStep } from './qualitySteps'

interface RenderQualityState {
  level: number
  step: QualityStep
  /** FPS của cửa sổ đo gần nhất (0 = chưa đo). */
  fps: number
  /** Chi phí render một frame đo gần nhất (ms); NaN = chưa đo (chỉ đo khi FPS thấp). */
  frameCostMs: number
  /** Ép một bậc cố định (công cụ dev / kiểm thử); null = tự động. */
  override: number | null
  setLevel: (level: number) => void
  setStats: (fps: number, frameCostMs: number) => void
  setOverride: (level: number | null) => void
}

/** Trạng thái chất lượng render hiện tại (không lưu). Cảnh đọc `step.detail` để tự cắt bớt. */
export const useRenderQuality = create<RenderQualityState>()((set) => ({
  level: 0,
  step: QUALITY_STEPS[0],
  fps: 0,
  frameCostMs: NaN,
  override: null,
  setLevel: (level) => set({ level, step: QUALITY_STEPS[level] }),
  setStats: (fps, frameCostMs) => set({ fps, frameCostMs }),
  setOverride: (override) => set({ override }),
}))
