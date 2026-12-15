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
  float px = aSize * uBaseSize * uSizeScale / dist;

  // Bảo toàn năng lượng: điểm nhỏ hơn uMinSize được vẽ đúng uMinSize nhưng mờ đi
  // theo tỉ lệ diện tích → không nhấp nháy khi zoom, không mất sao đột ngột.
  float alpha = uBrightness;
  if (px < uMinSize) {
    float k = px / uMinSize;
    alpha *= k * k;
    px = uMinSize;
  }
  px = min(px, uMaxSize);
  // Mờ dần khi camera đi xuyên qua sao để tránh một đốm sáng chiếm màn hình.
  alpha *= smoothstep(0.05, 0.6, dist);

  vColor = color;
  vAlpha = alpha;
  gl_PointSize = px;
  gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
}
