import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Points,
  ShaderMaterial,
  Sphere,
  Vector3,
  type Camera,
} from 'three'
import type { CreatedStar } from '@/types/creation'

/** Phần dữ liệu cần để vẽ điểm sáng (sao tự tạo, sao có hành tinh thật). */
export type GlowStar = Pick<CreatedStar, 'id' | 'position' | 'color' | 'luminosity' | 'glow'>

const _v = new Vector3()
const _c = new Color()

/** Độ sáng vượt ngưỡng bloom (như sao sáng trong thiên hà). */
const GLOW_BOOST = 1.6

const VERTEX = /* glsl */ `
attribute vec3 aColor;
attribute float aSize;
attribute float aAlpha;
uniform float uPixelRatio;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vColor = aColor;
  vAlpha = aAlpha;
  gl_PointSize = aSize * uPixelRatio;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// Quầng tròn: 1 ở tâm → 0,5 ở 20% → 0,1 ở 50% → 0 ở mép (như gradient cũ của sprite).
const FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d >= 1.0) discard;
  float a = d < 0.2 ? mix(1.0, 0.5, d / 0.2)
          : d < 0.5 ? mix(0.5, 0.1, (d - 0.2) / 0.3)
          : mix(0.1, 0.0, (d - 0.5) / 0.5);
  gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
}
`

/**
 * Điểm sáng của sao tự tạo ở thang thiên hà (không React): cả nhóm vẽ bằng một draw call (Points
 * cộng sáng), vượt ngưỡng bloom; kích thước theo quầng và độ sáng, nhỏ và mờ dần khi ở xa.
 */
export class StarGlowField {
  readonly group = new Group()
  private readonly material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uPixelRatio: { value: 1 } },
    blending: AdditiveBlending,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
  })
  private geometry = new BufferGeometry()
  private readonly points = new Points(this.geometry, this.material)
  private stars: readonly GlowStar[] = []

  constructor() {
    this.points.frustumCulled = false
    this.group.add(this.points)
  }

  setStars(stars: readonly GlowStar[]) {
    this.stars = stars
    const n = stars.length
    const positions = new Float32Array(n * 3)
    const colors = new Float32Array(n * 3)
    stars.forEach((s, i) => {
      positions.set(s.position, i * 3)
      colors.set(_c.set(s.color).multiplyScalar(GLOW_BOOST).toArray(), i * 3)
    })
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(positions, 3))
    g.setAttribute('aColor', new BufferAttribute(colors, 3))
    g.setAttribute('aSize', new BufferAttribute(new Float32Array(n), 1))
    g.setAttribute('aAlpha', new BufferAttribute(new Float32Array(n), 1))
    g.boundingSphere = new Sphere(new Vector3(), Number.MAX_VALUE)
    this.geometry.dispose()
    this.geometry = g
    this.points.geometry = g
  }

  update(camera: Camera, pixelRatio: number, hiddenId: string | null, visible: boolean) {
    this.points.visible = visible && this.stars.length > 0
    if (!this.points.visible) return
    this.material.uniforms.uPixelRatio.value = pixelRatio
    const sizes = this.geometry.attributes.aSize as BufferAttribute
    const alphas = this.geometry.attributes.aAlpha as BufferAttribute
    this.stars.forEach((star, i) => {
      if (star.id === hiddenId) {
        sizes.setX(i, 0)
        return
      }
      const dist = _v.set(...star.position).distanceTo(camera.position)
      // Gần (< ~500 ly) sáng rõ; xa thì nhỏ và mờ như các sao khác.
      const near = 1 / (1 + dist / 5)
      const lum = Math.min(1.6, Math.max(0.7, 1 + Math.log10(star.luminosity) * 0.15))
      sizes.setX(i, (6 + 22 * star.glow) * lum * (0.45 + 0.55 * near))
      alphas.setX(i, 0.35 + 0.65 * near)
    })
    sizes.needsUpdate = alphas.needsUpdate = true
  }

  dispose() {
    this.geometry.dispose()
    this.material.dispose()
  }
}
