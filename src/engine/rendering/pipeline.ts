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

/**
 * Lượt vẽ đè cuối frame (sau bloom), vẽ thẳng ra màn hình: marker, vòng chọn… — luôn sắc nét,
 * không bị bụi che hay bloom làm nhoè.
 */
export type OverlayPass = (state: RootState) => void

const overlayPasses = new Set<OverlayPass>()

export function registerOverlayPass(pass: OverlayPass): () => void {
  overlayPasses.add(pass)
  return () => overlayPasses.delete(pass)
}

export function pipelineOverlayPasses(): ReadonlySet<OverlayPass> {
  return overlayPasses
}

/**
 * Lượt vẽ cảnh thêm, ngay sau cảnh chính và các lớp ghép, trước bloom (vào cùng target):
 * dùng cho cảnh có thang đo riêng (Hệ Mặt Trời, camera riêng, floating origin). Tự xoá depth.
 */
export interface ScenePass {
  /** false = frame này không vẽ gì (vd. chưa vào Hệ Mặt Trời) → pipeline giữ đường tối ưu. */
  active: () => boolean
  render: (state: RootState) => void
}

const scenePasses = new Set<ScenePass>()

export function registerScenePass(pass: ScenePass): () => void {
  scenePasses.add(pass)
  return () => scenePasses.delete(pass)
}

export function pipelineScenePasses(): ReadonlySet<ScenePass> {
  return scenePasses
}
