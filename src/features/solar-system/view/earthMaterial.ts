import { ShaderMaterial, Vector3, type Texture } from 'three'

const VERT = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv;
varying vec3 vWorldNormal;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`

const FRAG = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uDayMap;
uniform sampler2D uNightMap;
uniform sampler2D uCloudsMap;
uniform vec3 uSunDir;
uniform float uCloudOffset;
varying vec2 vUv;
varying vec3 vWorldNormal;
void main() {
  #include <logdepthbuf_fragment>
  vec3 n = normalize(vWorldNormal);
  float ndl = dot(n, uSunDir);
  float lit = max(ndl, 0.0);
  // Đèn đô thị hiện mượt qua đường chạng vạng và tắt hẳn ở mặt ngày (GLSL yêu cầu edge0 < edge1).
  float nightMask = 1.0 - smoothstep(-0.22, 0.08, ndl);

  vec3 day = texture2D(uDayMap, vUv).rgb;
  float cloud = texture2D(uCloudsMap, vec2(vUv.x + uCloudOffset, vUv.y)).r;
  vec3 surface = mix(day, vec3(0.92, 0.94, 0.97), cloud * 0.85);
  // Khớp độ sáng Lambert của MeshStandardMaterial dưới PointLight(3.2) + AmbientLight(0.035).
  vec3 color = surface * (lit * 1.02 + 0.012);

  vec3 night = texture2D(uNightMap, vUv).rgb * (1.0 - cloud * 0.55);
  color += night * vec3(1.0, 0.88, 0.65) * nightMask * 0.95;

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/**
 * Vật liệu Trái Đất một lượt vẽ (1 draw call): ghép bản đồ ngày (Blue Marble), đèn đêm
 * (Black Marble) theo hướng Mặt Trời và lớp mây trôi nhẹ — không thêm overdraw hay alpha pass.
 */
export function createEarthMaterial(
  dayPlaceholder: Texture,
  blackPlaceholder: Texture,
): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uDayMap: { value: dayPlaceholder },
      uNightMap: { value: blackPlaceholder },
      uCloudsMap: { value: blackPlaceholder },
      uSunDir: { value: new Vector3(1, 0, 0) },
      uCloudOffset: { value: 0 },
    },
  })
}
