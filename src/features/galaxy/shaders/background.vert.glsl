// Sao nền ở vô cực: chỉ xoay theo camera, không tịnh tiến → không bao giờ bay tới được.
attribute vec3 color;
attribute float aSize;

uniform float uPixelRatio;
uniform float uBrightness;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 viewDir = mat3(viewMatrix) * position;
  vec4 clip = projectionMatrix * vec4(viewDir, 1.0);
  // Đặt sát mặt phẳng xa (không ghi / không kiểm tra depth nên không cần log depth).
  clip.z = clip.w * 0.99999;
  gl_Position = clip;

  // Điểm nhỏ hơn 1 px: giữ 1 px và giảm độ sáng theo diện tích (không nhấp nháy).
  float px = aSize * uPixelRatio;
  float a = uBrightness;
  if (px < 1.0) { a *= px * px; px = 1.0; }
  gl_PointSize = px;
  vColor = color;
  vAlpha = a;
}
