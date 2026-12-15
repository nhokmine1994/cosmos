import type { RootState } from '@react-three/fiber'

/**
 * Cách vẽ MỘT frame hoàn chỉnh. Mặc định là gl.render(scene, camera); khi có pipeline nhiều
 * pass (vd. LowResLayer) thì pipeline đó đăng ký hàm của nó để công cụ đo (benchmark) vẽ đúng
 * những gì người dùng thấy.
 */
type FrameRenderer = (state: RootState) => void

let custom: FrameRenderer | null = null

export function setFrameRenderer(fn: FrameRenderer | null) {
  custom = fn
}

export function renderFrame(state: RootState) {
  if (custom) custom(state)
  else state.gl.render(state.scene, state.camera)
}
