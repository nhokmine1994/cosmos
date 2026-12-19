import { ShaderMaterial, Vector3, Vector4, type IUniform, type Texture } from 'three'

const VERT = /* glsl */ `
attribute vec2 baseUv;
uniform vec3 uOrigin;
varying vec2 vUv;
varying vec2 vBaseUv;
varying vec3 vNormal;
varying vec3 vUp;
varying vec3 vView;
void main() {
  vUv = uv;
  vBaseUv = baseUv;
  vNormal = normal;
  vUp = position + uOrigin;
  // Không xoay: cảnh mặt đất nằm sẵn trong hệ gắn với Trái Đất, camera ở gốc.
  vec4 world = modelMatrix * vec4(position, 1.0);
  vView = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

const FRAG = /* glsl */ `
uniform sampler2D uDayMap;
uniform sampler2D uNightMap;
uniform sampler2D uCloudsMap;
uniform sampler2D uImageA;
uniform sampler2D uImageB;
// xy = lệch, z = tỉ lệ, w = 1 nếu có ảnh.
uniform vec4 uRectA;
uniform vec4 uRectB;
uniform float uFade;
uniform float uImagery;
uniform float uClouds;
uniform float uNight;
uniform float uNear;
uniform float uCloudOffset;
uniform vec3 uSunDir;
uniform vec3 uHaze;
uniform float uExposure;
varying vec2 vUv;
varying vec2 vBaseUv;
varying vec3 vNormal;
varying vec3 vUp;
varying vec3 vView;
void main() {
  vec3 up = normalize(vUp);
  float sun = dot(up, uSunDir);
  // Rẽ nhánh theo uniform: ô đã có ảnh riêng (đa số) chỉ đọc đúng một texture.
  bool settled = uFade >= 1.0 && uRectB.w > 0.5;
  vec3 base = vec3(0.0);
  if (!settled || uImagery < 1.0) base = texture2D(uDayMap, vBaseUv).rgb;
  vec3 surface = base;
  if (uImagery > 0.0) {
    vec3 b = base;
    if (uRectB.w > 0.5) b = texture2D(uImageB, uRectB.xy + vUv * uRectB.z).rgb;
    if (uFade < 1.0) {
      vec3 a = base;
      if (uRectA.w > 0.5) a = texture2D(uImageA, uRectA.xy + vUv * uRectA.z).rgb;
      b = mix(a, b, uFade);
    }
    surface = mix(base, b, uImagery);
  }
  // Ảnh Sentinel-2 vốn tối, qua tone mapping càng chìm: nâng vùng tối khi xem gần như bản đồ ảnh.
  vec3 lifted = pow(surface, vec3(0.8));
  lifted *= mix(1.45, 0.72, smoothstep(0.1, 0.7, dot(lifted, vec3(0.3, 0.55, 0.15))));
  surface = mix(surface, lifted, uNear);

  float cloud = 0.0;
  if (uClouds > 0.0) {
    cloud = texture2D(uCloudsMap, vec2(vBaseUv.x + uCloudOffset, vBaseUv.y)).r * uClouds;
    surface = mix(surface, vec3(0.92, 0.94, 0.97), cloud * 0.85);
  }
  // Ở xa: đúng công thức của quả cầu (earthMaterial). Gần mặt đất: thêm ánh trời và nền sáng ban
  // đêm để luôn đọc được cảnh, bóng núi theo pháp tuyến địa hình.
  float lit = max(dot(normalize(vNormal), uSunDir), 0.0);
  float daylight = smoothstep(-0.12, 0.3, sun);
  // Bù sáng có trần: sườn dốc hứng thẳng nắng không cháy trắng.
  float exposed = 1.1 * lit * uExposure / (1.0 + lit * (uExposure - 1.0));
  float light = mix(lit * 1.02, exposed, uNear) + mix(0.012, 0.42 + 0.23 * daylight, uNear);
  vec3 color = surface * light;
  if (uNight > 0.0) {
    float nightMask = 1.0 - smoothstep(-0.22, 0.08, sun);
    vec3 night = texture2D(uNightMap, vBaseUv).rgb * (1.0 - cloud * 0.55);
    color += night * vec3(1.0, 0.88, 0.65) * nightMask * 0.95 * uNight;
  }
  // Sương xa: uHaze = (mật độ dọc đường nhìn, mức trần, độ sáng ban đêm).
  float haze = (1.0 - exp(-length(vView) * uHaze.x)) * uHaze.y;
  color = mix(color, vec3(0.42, 0.58, 0.8) * mix(uHaze.z, 0.85, daylight), haze);

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/** Uniform dùng chung (cùng tham chiếu) cho mọi ô và chỏm cực. */
export interface SharedUniforms extends Record<string, IUniform> {
  uDayMap: IUniform<Texture>
  uNightMap: IUniform<Texture>
  uCloudsMap: IUniform<Texture>
  uImagery: IUniform<number>
  uClouds: IUniform<number>
  uNight: IUniform<number>
  uNear: IUniform<number>
  uCloudOffset: IUniform<number>
  uSunDir: IUniform<Vector3>
  uHaze: IUniform<Vector3>
  /** Bù sáng khi Mặt Trời thấp, như phơi sáng tự động. */
  uExposure: IUniform<number>
}

export function createSharedUniforms(placeholder: Texture): SharedUniforms {
  return {
    uDayMap: { value: placeholder },
    uNightMap: { value: placeholder },
    uCloudsMap: { value: placeholder },
    uImagery: { value: 0 },
    uClouds: { value: 1 },
    uNight: { value: 1 },
    uNear: { value: 0 },
    uCloudOffset: { value: 0 },
    uSunDir: { value: new Vector3(1, 0, 0) },
    uHaze: { value: new Vector3() },
    uExposure: { value: 1 },
  }
}

/** Vật liệu một ô: texture nền + hai lớp ảnh vệ tinh (cũ → mới) để đổi mức chi tiết không chớp. */
export function createSurfaceMaterial(shared: SharedUniforms, placeholder: Texture) {
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      ...shared,
      uOrigin: { value: new Vector3() },
      uImageA: { value: placeholder },
      uImageB: { value: placeholder },
      uRectA: { value: new Vector4() },
      uRectB: { value: new Vector4() },
      uFade: { value: 1 },
    },
  })
}
