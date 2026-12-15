import {
  AddEquation,
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ZeroFactor,
  type Material,
} from 'three'

/**
 * Blending cho vật liệu vẽ vào LowResLayer. Một target RGBA cho hai loại lớp:
 * - rgb: cộng dồn ánh sáng (shader xuất vec4(màu · a, 0));
 * - alpha: nhân dồn độ truyền qua, bắt đầu từ 1 (shader lớp che xuất vec4(0, 0, 0, a) → alpha *= 1 − a).
 * Cả hai phép đều giao hoán nên không cần sắp xếp thứ tự vẽ.
 */
export function applyLayerBlending(material: Material) {
  material.blending = CustomBlending
  material.blendEquation = AddEquation
  material.blendSrc = OneFactor
  material.blendDst = OneFactor
  material.blendEquationAlpha = AddEquation
  material.blendSrcAlpha = ZeroFactor
  material.blendDstAlpha = OneMinusSrcAlphaFactor
  material.transparent = true
  material.depthWrite = false
  // Target không có depth buffer (xem LowResLayer).
  material.depthTest = false
}
