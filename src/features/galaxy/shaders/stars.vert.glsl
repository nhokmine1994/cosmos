// Sao dạng điểm: kích thước theo khoảng cách (phối cảnh), có sàn và trần pixel.
#include <cosmos_logdepth>

attribute vec4 aColorSize;   // rgb = màu, a = kích thước; Uint8 chuẩn hoá (xem packStarAttributes.ts)

uniform vec2 uUnpack;        // (thang màu, thang kích thước)
uniform float uBaseSize;     // kích thước "thế giới" của sao hệ số 1
uniform float uSizeScale;    // chiều cao viewport (px) / (2·tan(fov/2))
uniform float uMinSize;      // px — dưới mức này giảm độ sáng thay vì thu nhỏ (chống lấp lánh)
uniform float uMaxSize;      // px
uniform float uBrightness;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  float dist = max(-mvPosition.z, 1e-3);

  // r = kích thước ảnh phối cảnh / uMinSize; "thông lượng" (diện tích, ∝ 1/d²) = r².
  float r = aColorSize.a * uUnpack.y * (uBaseSize * uSizeScale / uMinSize) / dist;
  // Sao xa (r < 1): giữ kích thước uMinSize, giảm độ sáng theo thông lượng → không nhấp nháy khi zoom.
  // Sao gần: kích thước tăng theo căn bậc bốn của thông lượng = √r, để không thành "bông tuyết".
  float alpha = uBrightness * min(r * r, 1.0);
  // Mờ dần khi camera đi xuyên qua sao để tránh một đốm sáng chiếm màn hình.
  alpha *= smoothstep(0.05, 0.6, dist);

  vColor = aColorSize.rgb * uUnpack.x;
  vAlpha = alpha;
  gl_PointSize = min(uMinSize * sqrt(max(r, 1.0)), uMaxSize);
  gl_Position = applyLogDepth(projectionMatrix * mvPosition);
}
