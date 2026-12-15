// Quầng sáng lõi: tích phân giải tích của hai phân bố Gauss 3D dẹt dọc tia nhìn.
// Không có mép, không phụ thuộc góc nhìn, đúng cả khi camera nằm trong lõi.
#include <common>
#include <logdepthbuf_pars_fragment>

uniform vec3 uCameraLocal;   // vị trí camera trong hệ toạ độ cục bộ của lõi
uniform float uFlatten;      // tỉ lệ dẹt trục y
uniform vec2 uSigma;         // σ của lõi sắc và của quầng rộng
uniform vec2 uWeight;        // độ sáng tương ứng
uniform vec3 uColorInner;
uniform vec3 uColorOuter;

varying vec3 vLocalPos;

float erfApprox(float x) {
  // Abramowitz–Stegun 7.1.27, sai số < 5e-4.
  float s = sign(x);
  x = abs(x);
  float t = 1.0 + x * (0.278393 + x * (0.230389 + x * (0.000972 + x * 0.078108)));
  t *= t;
  return s * (1.0 - 1.0 / (t * t));
}

// ∫₀^∞ exp(-|o + t·d|² / 2σ²) dt (trong không gian đã giãn trục y).
float gaussRay(vec3 o, vec3 d, float sigma) {
  float a = dot(d, d);
  float b = dot(o, d);
  float c = dot(o, o);
  float s2 = 2.0 * sigma * sigma;
  float closest = max(c - b * b / a, 0.0);
  float u0 = b / sqrt(a * s2);
  return exp(-closest / s2) * sqrt(s2 / a) * 0.8862269 * (1.0 - erfApprox(u0));
}

void main() {
  vec3 scale = vec3(1.0, 1.0 / uFlatten, 1.0);
  vec3 o = uCameraLocal * scale;
  vec3 d = normalize(vLocalPos - uCameraLocal) * scale;

  // Chuẩn hoá theo σ·√(2π) để trọng số ≈ độ sáng khi nhìn xuyên tâm.
  float inner = gaussRay(o, d, uSigma.x) / (uSigma.x * 2.5066283) * uWeight.x;
  float outer = gaussRay(o, d, uSigma.y) / (uSigma.y * 2.5066283) * uWeight.y;

  vec3 col = uColorInner * inner + uColorOuter * outer;
  // Bão hoà mềm để tâm không cháy trắng gắt.
  col = 1.0 - exp(-col);
  gl_FragColor = vec4(col, 1.0);
  #include <logdepthbuf_fragment>
}
