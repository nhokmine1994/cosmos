import { AdditiveBlending, Color, ShaderMaterial, Vector3 } from 'three'

const VERT = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vNormal;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`

const FRAG = /* glsl */ `
#include <logdepthbuf_pars_fragment>
uniform vec3 uColor;
uniform vec3 uSunDir;
uniform float uOpacity;
varying vec3 vNormal;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
void main() {
  #include <logdepthbuf_fragment>
  float rim = pow(1.0 - max(dot(vViewDir, vNormal), 0.0), 2.6);
  // Phía ngày sáng, vành chạng vạng mờ dần sang phía đêm.
  float day = smoothstep(-0.35, 0.45, dot(vWorldNormal, uSunDir));
  gl_FragColor = vec4(uColor * rim * day * uOpacity, 1.0);
}`

/**
 * Khí quyển đơn giản: vỏ cầu lớn hơn hành tinh một chút, sáng ở viền (fresnel) phía được chiếu.
 * Cộng sáng, không ghi depth.
 */
export function createAtmosphereMaterial(color = '#5d9bff'): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uColor: { value: new Color(color).multiplyScalar(1.4) },
      uSunDir: { value: new Vector3(1, 0, 0) },
      uOpacity: { value: 1 },
    },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
}

/** Đổi màu khí quyển tại chỗ (xem trước khi chỉnh màu). */
export function setAtmosphereColor(material: ShaderMaterial, color: string) {
  ;(material.uniforms.uColor.value as Color).set(color).multiplyScalar(1.4)
}
