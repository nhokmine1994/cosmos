import type { RootState } from '@react-three/fiber'
import { PerspectiveCamera, type IUniform } from 'three'

/**
 * Cập nhật `uSizeScale` = chiều cao drawing buffer / (2·tan(fov/2)) để kích thước điểm (px)
 * khớp phép chiếu phối cảnh ở mọi độ phân giải / DPR; nhân DPR cho ngưỡng uMinSize/uMaxSize
 * (khai báo theo CSS px). Gọi trong useFrame.
 */
export function applyPointSizeScale(
  uniforms: Record<string, IUniform>,
  { camera, gl }: RootState,
  cssMin?: number,
  cssMax?: number,
) {
  const fov = camera instanceof PerspectiveCamera ? camera.fov : 60
  const dpr = gl.getPixelRatio()
  uniforms.uSizeScale.value = gl.domElement.height / (2 * Math.tan((fov * Math.PI) / 360))
  if (cssMin !== undefined) uniforms.uMinSize.value = cssMin * dpr
  if (cssMax !== undefined) uniforms.uMaxSize.value = cssMax * dpr
}
