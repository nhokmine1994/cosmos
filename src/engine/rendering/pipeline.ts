import type { RootState } from '@react-three/fiber'
import type { Texture } from 'three'

/**
 * Một lớp vẽ riêng tham gia vào frame (vd. LowResLayer):
 * - `prepare`: vẽ vào target riêng của nó, trước cảnh chính;
 * - `composite`: ghép lên target đang bound (màn hình hoặc target cảnh của hiệu ứng hậu kỳ),
 *   sau khi cảnh chính đã vẽ. autoClear đang tắt.
 */
export interface PipelineLayer {
  prepare: (state: RootState) => void
  composite: (state: RootState) => void
  /**
   * Texture (rgb = ánh sáng cộng, a = độ truyền qua) để hiệu ứng hậu kỳ tự ghép trong pass cuối
   * của nó thay cho `composite` — tiết kiệm một pass đọc-ghi toàn màn hình.
   */
  overlay?: Texture
}

const layers = new Set<PipelineLayer>()

export function registerPipelineLayer(layer: PipelineLayer): () => void {
  layers.add(layer)
  return () => layers.delete(layer)
}

export function pipelineLayers(): ReadonlySet<PipelineLayer> {
  return layers
}
