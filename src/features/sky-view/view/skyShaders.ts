/**
 * Shader bầu trời nhìn từ mặt đất. Mọi hướng trong hệ tại chỗ: x = Đông, y = lên, z = Nam. Màu xuất
 * thẳng theo màn hình như các lớp thiên hà (không tone mapping), để giống nhau khi bật / tắt bloom.
 */
const COMMON = /* glsl */ `
uniform mat3 uToLocal;
uniform vec2 uTan;
uniform float uPx;       // radian mỗi pixel ở giữa màn hình
uniform vec3 uSun;
uniform float uSunAlt;   // độ
uniform float uSunShown; // phần đĩa Mặt Trời còn lộ (nhật thực)
uniform float uMoonLight;
varying vec2 vNdc;

vec3 viewDirection() { return normalize(uToLocal * vec3(vNdc * uTan, -1.0)); }
float daylight() { return smoothstep(-7.0, 9.0, uSunAlt) * mix(0.07, 1.0, uSunShown); }
float twilight() { return smoothstep(-16.0, -2.0, uSunAlt) * (1.0 - smoothstep(3.0, 16.0, uSunAlt)); }

vec3 skyLight(vec3 d) {
  float h = max(d.y, 0.0);
  float path = 1.0 / (1.0 + 5.0 * h);
  float day = daylight();
  float dusk = twilight();
  float side = dot(normalize(d.xz + 1e-5), normalize(uSun.xz + 1e-5)) * 0.5 + 0.5;
  vec3 c = mix(vec3(0.09, 0.24, 0.56), vec3(0.5, 0.65, 0.78), pow(path, 1.6)) * day;
  c += vec3(0.03, 0.06, 0.15) * smoothstep(-18.0, -4.0, uSunAlt) * (1.0 - 0.7 * day);
  c += vec3(0.85, 0.36, 0.1) * exp(-h * 7.0) * (0.12 + 0.88 * side * side * side) * dusk * 0.8;
  c += vec3(0.16, 0.08, 0.17) * exp(-h * 2.6) * dusk * 0.7;
  c += vec3(0.005, 0.008, 0.017) + vec3(0.011, 0.016, 0.026) * path * path;
  c += vec3(0.024, 0.038, 0.07) * uMoonLight * (0.45 + 0.7 * path) * (1.0 - day);
  return c;
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
// Nhiễu nhỏ dưới một mức màu: trời chuyển màu không bị sọc.
vec3 dither(vec3 c) { return c + (hash(gl_FragCoord.xy) - 0.5) / 255.0; }
`

export const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

/** Dải Ngân Hà, khí quyển, Mặt Trời, Mặt Trăng: phủ kín màn hình. */
export const DOME_FRAG = /* glsl */ `
${COMMON}
uniform float uSunRadius;
uniform vec3 uMoon;
uniform float uMoonRadius;
uniform vec3 uMoonRight;
uniform vec3 uMoonUp;
uniform vec3 uMoonSun;   // hướng tới Mặt Trời trong hệ (phải, lên, về phía người nhìn)
uniform sampler2D uMoonMap;
uniform float uMoonLod;
uniform mat3 uToScene;
uniform sampler2D uMilkyMap; // căn bậc hai độ sáng theo (kinh độ, vĩ độ) thiên hà

/** Trục cảnh: +Y = cực Bắc thiên hà, −Z = tâm thiên hà, −X = kinh độ 90°. */
vec3 milkyWay(vec3 d) {
  vec3 g = uToScene * d;
  vec2 uv = vec2(atan(-g.x, -g.z) / 6.2831853, 0.5 + asin(clamp(g.y, -1.0, 1.0)) / 3.1415927);
  float v = textureLod(uMilkyMap, uv, 0.0).r;
  float light = pow(max(0.0, v - 0.13) / 0.87, 1.3);
  return mix(vec3(0.36, 0.42, 0.54), vec3(0.6, 0.54, 0.47), smoothstep(0.08, 0.5, light)) * light;
}

void main() {
  vec3 d = viewDirection();
  vec3 c = skyLight(d);
  float day = daylight();

  // Dải Ngân Hà: chỉ khi trời tối, mờ dần sát chân trời và khi trăng sáng.
  float dark = 1.0 - smoothstep(-16.0, -8.0, uSunAlt);
  float milky = dark * (1.0 - 0.7 * uMoonLight) * smoothstep(0.0, 0.3, d.y);
  if (milky > 0.0) c += milkyWay(d) * milky * smoothstep(uMoonRadius, uMoonRadius * 1.3, length(d - uMoon));

  // Mặt Trời: quầng sáng rồi tới đĩa; thấp thì ngả cam.
  float toSun = max(dot(d, uSun), 0.0);
  float low = 1.0 - smoothstep(0.0, 0.22, uSun.y);
  vec3 sunTint = mix(vec3(1.0, 0.95, 0.84), vec3(1.0, 0.55, 0.22), low);
  float up = smoothstep(-0.03, 0.02, uSun.y);
  c += sunTint * (pow(toSun, 40.0) * 0.14 + pow(toSun, 700.0) * 0.4) * up * uSunShown;

  float moonDistance = length(d - uMoon);
  float moonCover = 1.0 - smoothstep(uMoonRadius - uPx, uMoonRadius + uPx, moonDistance);
  float sunDistance = length(d - uSun);
  float sunDisc = 1.0 - smoothstep(uSunRadius - uPx, uSunRadius + uPx, sunDistance);
  c += sunTint * sunDisc * (1.0 - moonCover) * 1.5;
  // Nhật hoa khi Mặt Trời bị che gần kín.
  float total = 1.0 - smoothstep(0.0, 0.03, uSunShown);
  if (total > 0.0) {
    float r = sunDistance / uSunRadius;
    float corona = 0.9 / (1.0 + 3.0 * pow(max(r - 1.0, 0.0), 1.4));
    c += vec3(0.8, 0.85, 1.0) * total * (1.0 - moonCover) * corona * (1.0 - smoothstep(1.0, 6.0, r));
  }

  if (moonCover > 0.0) {
    vec2 p = vec2(dot(d, uMoonRight), dot(d, uMoonUp)) / uMoonRadius;
    vec3 n = normalize(vec3(p, sqrt(max(0.0, 1.0 - dot(p, p)))));
    vec2 uv = vec2(
      0.5 + atan(n.x, n.z) / 6.2831853,
      0.5 + asin(clamp(n.y, -1.0, 1.0)) / 3.1415927
    );
    float albedo = textureLod(uMoonMap, uv, uMoonLod).r;
    // Đất Mặt Trăng tán xạ ngược: sáng gần đều, chỉ tối nhanh ở ranh giới ngày đêm.
    float lit = pow(clamp(dot(n, uMoonSun) * 1.6, 0.0, 1.0), 0.55);
    float lowMoon = 1.0 - smoothstep(0.0, 0.25, uMoon.y);
    vec3 tint = mix(vec3(1.0, 0.98, 0.93), vec3(1.0, 0.72, 0.42), lowMoon);
    float light = lit * mix(0.95, 0.5, day) + 0.02 * (1.0 - day);
    c += tint * (0.28 + albedo) * light * moonCover;
  } else if (uMoon.y > -0.05) {
    float halo = max(0.0, 1.0 - (moonDistance - uMoonRadius) / 0.22);
    c += vec3(0.1, 0.12, 0.17) * halo * halo * halo * uMoonLight * (1.0 - day);
  }
  gl_FragColor = vec4(dither(c), 1.0);
}`

/** Mặt đất: che mọi thứ dưới chân trời. */
export const GROUND_FRAG = /* glsl */ `
${COMMON}
uniform vec3 uTint;
uniform float uHills; // chiều cao đồi (sin của góc); 0 = mặt biển phẳng

void main() {
  vec3 d = viewDirection();
  vec2 ring = normalize(d.xz + 1e-6);
  float hill = uHills * (0.15 + 0.6 * noise(ring * 5.0 + 11.0) + 0.25 * noise(ring * 23.0 + 5.0));
  float cover = 1.0 - smoothstep(-uPx, uPx, d.y - hill);
  if (cover <= 0.0) discard;

  float day = daylight();
  float light = day * (0.3 + 0.75 * sqrt(max(uSun.y, 0.0)));
  light += twilight() * 0.07 + uMoonLight * 0.07 * (1.0 - day) + 0.022;
  float down = max(-d.y, 0.0);
  vec2 p = d.xz / max(down, 0.01);
  float grain = noise(p * 1.7) * 0.5 + noise(p * 6.0 + 9.0) * 0.3 + noise(p * 17.0) * 0.2;
  grain = mix(0.5, grain, smoothstep(0.02, 0.3, down));
  vec3 c = uTint * light * (0.62 + 0.76 * grain);
  // Xa thì chìm vào sương của chân trời; ban đêm giữ tối để thấy rõ đường chân trời.
  float haze = exp(-down * 14.0) * (0.1 + 0.55 * day);
  c = mix(c, skyLight(vec3(d.x, 0.0, d.z)), haze);
  gl_FragColor = vec4(dither(c), cover);
}`

export const POINT_VERT = /* glsl */ `
attribute vec3 color;
attribute float aMag;
uniform float uPixelRatio;
uniform float uLimit;
uniform float uZoom;
uniform vec3 uUp;
uniform vec3 uMoonDir;
uniform float uMoonRadius;
varying vec3 vColor;

void main() {
  float sinAlt = dot(position, uUp);
  // Không khí dày hơn ở gần chân trời làm sao mờ đi (0,2 cấp mỗi bề dày khí quyển).
  float mag = aMag + 0.2 * (1.0 / (max(sinAlt, 0.0) + 0.06) - 0.943);
  float seen = clamp((uLimit + 0.5 - mag) / 1.6, 0.0, 1.0);
  if (sinAlt < -0.03 || length(position - uMoonDir) < uMoonRadius) seen = 0.0;
  vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  clip.z = 0.0;
  gl_Position = seen > 0.0 ? clip : vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = clamp(8.2 - 1.15 * mag, 2.5, 12.0) * uZoom * uPixelRatio;
  vColor = color * min(1.0, pow(10.0, -0.13 * (mag - 3.2))) * seen;
}`

export const POINT_FRAG = /* glsl */ `
varying vec3 vColor;
void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;
  gl_FragColor = vec4(vColor * exp(-r2 * 3.2) * (1.0 - r2) * 1.25, 1.0);
}`
