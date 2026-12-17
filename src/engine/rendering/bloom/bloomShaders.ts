/** Shader cho BloomEffect. Mọi pass vẽ một tam giác phủ màn hình (position đã ở clip space). */

export const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

/**
 * Lọc sáng + thu nhỏ từ ảnh cảnh. 4 mẫu bilinear chéo phủ đúng ô ratio×ratio pixel nguồn để
 * sao 1 pixel không nhấp nháy khi camera trôi. Ngưỡng mềm (knee) theo kênh sáng nhất; trọng số
 * Karis 1/(1+độ sáng) giảm "đom đóm" (một sao rất sáng chiếm cả ô).
 */
export const PREFILTER_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uOffset;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;

vec3 pick(vec2 uv, out float w) {
  vec3 c = texture2D(tSrc, uv).rgb;
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  c *= max(soft, br - uThreshold) / max(br, 1e-4);
  w = 1.0 / (1.0 + max(c.r, max(c.g, c.b)));
  return c * w;
}

void main() {
  float w0, w1, w2, w3;
  vec3 s = pick(vUv + vec2(-uOffset.x, -uOffset.y), w0);
  s += pick(vUv + vec2(uOffset.x, -uOffset.y), w1);
  s += pick(vUv + vec2(-uOffset.x, uOffset.y), w2);
  s += pick(vUv + vec2(uOffset.x, uOffset.y), w3);
  gl_FragColor = vec4(s / max(w0 + w1 + w2 + w3, 1e-4), 1.0);
}`

/** Thu nhỏ ½ (dual filter): tâm ×4 + 4 góc. */
export const DOWN_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uOffset;
varying vec2 vUv;
void main() {
  vec3 s = texture2D(tSrc, vUv).rgb * 4.0;
  s += texture2D(tSrc, vUv - uOffset).rgb;
  s += texture2D(tSrc, vUv + uOffset).rgb;
  s += texture2D(tSrc, vUv + vec2(uOffset.x, -uOffset.y)).rgb;
  s += texture2D(tSrc, vUv - vec2(uOffset.x, -uOffset.y)).rgb;
  gl_FragColor = vec4(s * 0.125, 1.0);
}`

/** Phóng to ×2 (dual filter, 8 mẫu hình lều), cộng dồn vào mức trên bằng blending. */
export const UP_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uOffset;
varying vec2 vUv;
void main() {
  vec2 o = uOffset;
  vec3 s = texture2D(tSrc, vUv + vec2(-o.x * 2.0, 0.0)).rgb;
  s += texture2D(tSrc, vUv + vec2(-o.x, o.y)).rgb * 2.0;
  s += texture2D(tSrc, vUv + vec2(0.0, o.y * 2.0)).rgb;
  s += texture2D(tSrc, vUv + vec2(o.x, o.y)).rgb * 2.0;
  s += texture2D(tSrc, vUv + vec2(o.x * 2.0, 0.0)).rgb;
  s += texture2D(tSrc, vUv + vec2(o.x, -o.y)).rgb * 2.0;
  s += texture2D(tSrc, vUv + vec2(0.0, -o.y * 2.0)).rgb;
  s += texture2D(tSrc, vUv + vec2(-o.x, -o.y)).rgb * 2.0;
  gl_FragColor = vec4(s / 12.0, 1.0);
}`

/**
 * Ghép ra màn hình:
 * (cảnh + ánh sáng lớp phủ + bloom · cường độ) · độ truyền qua của lớp phủ, sau đó nén mềm vùng
 * sáng cao (> 0.85) để không cháy trắng ở lõi thiên hà hay cận cảnh Mặt Trời mà vẫn giữ nguyên
 * vùng tối/trung tính và bảo toàn sắc độ.
 * Lớp phủ (rgb = ánh sáng, a = truyền qua) là lớp sprite mềm độ phân giải thấp; không có thì
 * tOverlay là texture đen alpha 1.
 */
export const COMPOSITE_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform sampler2D tOverlay;
uniform float uIntensity;
varying vec2 vUv;

vec3 softRollOff(vec3 c) {
  float peak = max(c.r, max(c.g, c.b));
  float knee = 0.85;
  if (peak <= knee) return c;
  float over = peak - knee;
  float head = 1.0 - knee;
  float mapped = knee + head * (over / (over + head));
  return c * (mapped / peak);
}

void main() {
  vec4 o = texture2D(tOverlay, vUv);
  vec3 c = (texture2D(tScene, vUv).rgb + texture2D(tBloom, vUv).rgb * uIntensity + o.rgb) * o.a;
  gl_FragColor = vec4(softRollOff(c), 1.0);
}`
