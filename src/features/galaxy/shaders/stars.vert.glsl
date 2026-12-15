// Sao dạng điểm: kích thước theo khoảng cách (phối cảnh), có sàn và trần pixel.
#include <common>
#include <logdepthbuf_pars_vertex>

attribute vec3 color;
attribute float aSize;

uniform float uBaseSize;   // kích thước "thế giới" của sao hệ số 1
uniform float uSizeScale;  // chiều cao viewport (px) / (2·tan(fov/2))
uniform float uMinSize;    // px — dưới mức này giảm độ sáng thay vì thu nhỏ (chống lấp lánh)
uniform float uMaxSize;    // px
uniform float uBrightness;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  float dist = max(-mvPosition.z, 1e-3);
  // "Thông lượng" ~ diện tích ảnh theo phép chiếu phối cảnh (∝ 1/d²), đơn vị px².
  float ref = aSize * uBaseSize * uSizeScale / dist;
  float flux = ref * ref;
  float minArea = uMinSize * uMinSize;

  // Sao xa (flux nhỏ): giữ kích thước uMinSize, giảm độ sáng theo flux → không nhấp nháy khi zoom.
  // Sao gần: kích thước chỉ tăng theo căn bậc bốn của flux để không thành "bông tuyết" to.
  float alpha = uBrightness * min(flux / minArea, 1.0);
  float px = uMinSize * pow(max(flux / minArea, 1.0), 0.25);
  px = min(px, uMaxSize);
  // Mờ dần khi camera đi xuyên qua sao để tránh một đốm sáng chiếm màn hình.
  alpha *= smoothstep(0.05, 0.6, dist);

  vColor = color;
  vAlpha = alpha;
  gl_PointSize = px;
  gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
}
