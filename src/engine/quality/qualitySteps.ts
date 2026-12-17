/** Mức chi tiết nội dung: 'reduced' = cảnh tự cắt bớt phần tử (vẫn giữ ngưỡng tối thiểu của nó). */
export type SceneDetail = 'full' | 'reduced'

export interface QualityStep {
  /** Nhân với devicePixelRatio (đã giới hạn) → số pixel render. */
  resolutionScale: number
  /** Tỉ lệ độ phân giải của lớp sprite mềm (LowResLayer). */
  lowResScale: number
  /** Số mức mip tối đa cho Bloom (0 = tắt hoàn toàn). */
  bloomMaxLevels: number
  detail: SceneDetail
}

/** Các bậc từ đẹp nhất (0) tới nhẹ nhất. Hạ độ phân giải trước: ít thấy nhất với cảnh điểm/sprite mềm. */
export const QUALITY_STEPS: readonly QualityStep[] = [
  { resolutionScale: 1, lowResScale: 0.5, bloomMaxLevels: 5, detail: 'full' },
  { resolutionScale: 0.85, lowResScale: 0.5, bloomMaxLevels: 5, detail: 'full' },
  { resolutionScale: 0.75, lowResScale: 0.5, bloomMaxLevels: 3, detail: 'full' },
  { resolutionScale: 0.75, lowResScale: 0.35, bloomMaxLevels: 0, detail: 'reduced' },
  { resolutionScale: 0.65, lowResScale: 0.35, bloomMaxLevels: 0, detail: 'reduced' },
]
