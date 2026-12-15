import { useFrame, type RootState } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Vector2 } from 'three'
import { BloomEffect, type BloomSettings } from './bloom/BloomEffect'
import { setFrameRenderer } from './frameRenderer'
import {
  pipelineLayers,
  pipelineOverlayPasses,
  pipelineScenePasses,
  type PipelineLayer,
} from './pipeline'

interface RenderPipelineProps {
  /** null = không bloom: cảnh vẽ thẳng ra màn hình, không thêm pass nào. */
  bloom: BloomSettings | null
}

const _size = new Vector2()

/**
 * Sở hữu việc vẽ một frame: lớp riêng (prepare) → cảnh chính → ghép lớp riêng → bloom (nếu bật)
 * → lớp vẽ đè (OverlayLayer).
 * Đăng ký với frameRenderer để công cụ đo vẽ đúng những gì người dùng thấy.
 */
export function RenderPipeline({ bloom }: RenderPipelineProps) {
  const enabled = bloom !== null
  // Chỉ cấp phát target khi bloom bật; mức Thấp không tốn bộ nhớ hay băng thông cho bloom.
  const effect = useMemo(() => (enabled ? new BloomEffect(BLOOM_PLACEHOLDER) : null), [enabled])

  useEffect(() => {
    if (effect && bloom) effect.configure(bloom)
  }, [effect, bloom])

  useEffect(() => () => effect?.dispose(), [effect])

  const render = useMemo(
    () => (state: RootState) => {
      const { gl, scene, camera } = state
      const layers = pipelineLayers()
      for (const layer of layers) layer.prepare(state)

      if (effect) {
        gl.getDrawingBufferSize(_size)
        effect.setSize(_size.x, _size.y)
      }
      gl.setRenderTarget(effect ? effect.sceneTarget : null)
      gl.setClearColor(0x000000, 1)
      gl.clear(true, true, false)
      const autoClear = gl.autoClear
      gl.autoClear = false
      gl.render(scene, camera)
      const scenePasses = [...pipelineScenePasses()].filter((p) => p.active())
      // Có bloom: lớp đầu tiên cho phép (overlay) được ghép luôn trong pass cuối của bloom —
      // trừ khi có cảnh vẽ sau (Hệ Mặt Trời): bụi thiên hà ở xa, không được che hành tinh.
      let merged: PipelineLayer | null = null
      for (const layer of layers) {
        if (effect && !merged && layer.overlay && scenePasses.length === 0) merged = layer
        else layer.composite(state)
      }
      // Cảnh thang đo riêng (Hệ Mặt Trời) — vẫn qua bloom.
      for (const pass of scenePasses) pass.render(state)

      if (effect) {
        effect.setOverlay(merged?.overlay ?? null)
        effect.render(gl)
      }
      // Lớp vẽ đè (marker, vòng chọn) cuối cùng, thẳng ra màn hình.
      for (const pass of pipelineOverlayPasses()) pass(state)
      gl.autoClear = autoClear
    },
    [effect],
  )

  useEffect(() => {
    setFrameRenderer(render)
    return () => setFrameRenderer(null)
  }, [render])

  // Ưu tiên 1: R3F ngừng tự render, frame do pipeline này vẽ.
  useFrame(render, 1)
  return null
}

/** Giá trị tạm khi tạo; `configure` ghi đè ngay sau đó. */
const BLOOM_PLACEHOLDER: BloomSettings = {
  startScale: 0.5,
  levels: 5,
  threshold: 0.7,
  knee: 0.2,
  intensity: 0.6,
}
