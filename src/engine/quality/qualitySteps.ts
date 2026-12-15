/** Mức chi tiết nội dung: 'reduced' = cảnh tự cắt bớt phần tử (vẫn giữ ngưỡng tối thiểu của nó). */
export type SceneDetail = 'full' | 'reduced'

export interface QualityStep {
  /** Nhân với devicePixelRatio (đã giới hạn) → số pixel render. */
  resolutionScale: number
  detail: SceneDetail
}

/** Các bậc từ đẹp nhất (0) tới nhẹ nhất. Hạ độ phân giải trước: ít thấy nhất với cảnh điểm/sprite mềm. */
export const QUALITY_STEPS: readonly QualityStep[] = [
  { resolutionScale: 1, detail: 'full' },
  { resolutionScale: 0.85, detail: 'full' },
  { resolutionScale: 0.75, detail: 'full' },
  { resolutionScale: 0.75, detail: 'reduced' },
  { resolutionScale: 0.65, detail: 'reduced' },
]
