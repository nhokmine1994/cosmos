import type { RootState } from '@react-three/fiber'
import { renderFrame } from '../rendering/frameRenderer'

const pixel = new Uint8Array(4)

/**
 * Chi phí thật của một frame (ms): xả hàng đợi GPU, render một frame, chờ GPU xong (readPixels).
 * Không dùng timer query vì trên ANGLE/D3D11 (Chrome/Edge Windows) nó báo thiếu khi GPU quá tải.
 * Gây khựng khoảng một frame: chỉ gọi khi cần.
 */
export function measureFrameCost(state: RootState): number {
  const gl = state.gl.getContext()
  const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  sync()
  const t0 = performance.now()
  renderFrame(state)
  sync()
  return performance.now() - t0
}
