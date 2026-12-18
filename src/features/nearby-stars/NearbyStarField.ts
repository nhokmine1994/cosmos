import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three'
import { LY_PER_UNIT } from '@/features/objects/coordinates'
import { absoluteG, colorFromTeff, gaiaScenePosition, teffFromBpRp, type GaiaStar } from './model'

/** Parsec trên mỗi đơn vị cảnh (1 đv = 100 ly). */
const PC_PER_UNIT = LY_PER_UNIT / 3.26156

const VERTEX = /* glsl */ `
attribute vec3 aColor;
attribute float aAbsMag;
uniform float uPixelRatio;
uniform float uFade;
uniform float uPcPerUnit;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  // Cấp sao biểu kiến nhìn từ camera → kích thước / độ sáng điểm.
  float dpc = max(length(mv.xyz) * uPcPerUnit, 0.02);
  float m = aAbsMag + 5.0 * log(dpc / 10.0) / log(10.0);
  gl_PointSize = clamp(7.5 - 0.55 * m, 1.6, 10.0) * uPixelRatio;
  vAlpha = clamp(1.5 - 0.1 * m, 0.3, 1.0) * uFade;
  vColor = aColor;
  gl_Position = projectionMatrix * mv;
}
`

const FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d >= 1.0) discard;
  float a = exp(-d * d * 4.0);
  gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
}
`

/** Khoảng cách camera–Mặt Trời (đv cảnh) bắt đầu / hết mờ dần lớp sao lân cận. */
export const NEARBY_FADE_NEAR = 2
export const NEARBY_FADE_FAR = 8

export function nearbyFade(cameraToSun: number): number {
  const t = Math.min(
    1,
    Math.max(0, (cameraToSun - NEARBY_FADE_NEAR) / (NEARBY_FADE_FAR - NEARBY_FADE_NEAR)),
  )
  return 1 - t * t * (3 - 2 * t)
}

/**
 * Điểm sáng các sao Gaia quanh Mặt Trời (không React): một draw call cộng sáng; kích thước và độ
 * sáng theo cấp sao biểu kiến nhìn từ camera, màu theo BP−RP.
 */
export class NearbyStarField {
  readonly points: Points
  private readonly material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uPixelRatio: { value: 1 },
      uFade: { value: 0 },
      uPcPerUnit: { value: PC_PER_UNIT },
    },
    blending: AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    transparent: true,
    toneMapped: false,
  })
  private readonly geometry = new BufferGeometry()

  constructor() {
    this.points = new Points(this.geometry, this.material)
    this.points.frustumCulled = false
    this.points.visible = false
  }

  setStars(stars: readonly GaiaStar[]) {
    const n = stars.length
    const positions = new Float32Array(n * 3)
    const colors = new Float32Array(n * 3)
    const mags = new Float32Array(n)
    stars.forEach((s, i) => {
      positions.set(gaiaScenePosition(s), i * 3)
      colors.set(colorFromTeff(teffFromBpRp(s.bpRp ?? 2.5)), i * 3)
      mags[i] = absoluteG(s)
    })
    this.geometry.setAttribute('position', new BufferAttribute(positions, 3))
    this.geometry.setAttribute('aColor', new BufferAttribute(colors, 3))
    this.geometry.setAttribute('aAbsMag', new BufferAttribute(mags, 1))
  }

  update(pixelRatio: number, fade: number) {
    this.material.uniforms.uPixelRatio.value = pixelRatio
    this.material.uniforms.uFade.value = fade
    this.points.visible = fade > 0.001 && this.geometry.getAttribute('position') !== undefined
  }

  dispose() {
    this.geometry.dispose()
    this.material.dispose()
  }
}
