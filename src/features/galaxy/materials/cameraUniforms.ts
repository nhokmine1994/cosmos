import type { RootState } from '@react-three/fiber'
import { PerspectiveCamera, type IUniform } from 'three'

/**
 * Cập nhật các uniform phụ thuộc camera/viewport mỗi frame (gọi trong useFrame):
 * - `uSizeScale` = chiều cao drawing buffer / (2·tan(fov/2)) để kích thước điểm (px) khớp phối cảnh;
 * - `uLogDepthFC` = 2 / log2(far + 1) khi renderer bật logarithmic depth (0 = tắt);
 * - `uMinSize`/`uMaxSize` (nếu truyền) theo CSS px, nhân DPR.
 */
export function updateCameraUniforms(
  uniforms: Record<string, IUniform>,
  { camera, gl }: RootState,
  cssMin?: number,
  cssMax?: number,
) {
  const fov = camera instanceof PerspectiveCamera ? camera.fov : 60
  const dpr = gl.getPixelRatio()
  if (uniforms.uSizeScale) {
    uniforms.uSizeScale.value = gl.domElement.height / (2 * Math.tan((fov * Math.PI) / 360))
  }
  if (uniforms.uLogDepthFC) {
    const far = camera instanceof PerspectiveCamera ? camera.far : 1e6
    uniforms.uLogDepthFC.value = gl.capabilities.logarithmicDepthBuffer ? 2 / Math.log2(far + 1) : 0
  }
  if (cssMin !== undefined) uniforms.uMinSize.value = cssMin * dpr
  if (cssMax !== undefined) uniforms.uMaxSize.value = cssMax * dpr
}
