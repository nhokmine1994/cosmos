import type { RootState } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Texture,
} from 'three'
import { colorFromTeff } from '@/features/nearby-stars/model'
import { equatorialToScene, raDecToScene } from '@/features/solar-system/ephemeris/frames'
import { blackPlaceholderTexture } from '@/features/solar-system/textures/textureLoader'
import { BODIES } from '@/features/solar-system/model/solarSystem'
import { localDirection, separationDeg } from '../astro/horizon'
import { computeSky, sceneAxes, SKY_PLANETS, toLocal, type SkyState } from '../astro/sky'
import { FAINTEST_PLANET, writeSkyLabels } from './skyLabelLayout'
import { displayRadius, groundLook, limitingMagnitude, moonLight } from './skyLight'
import { DOME_FRAG, FULLSCREEN_VERT, GROUND_FRAG, POINT_FRAG, POINT_VERT } from './skyShaders'

const RAD = Math.PI / 180
/** Bán kính tối thiểu (px) của đĩa Mặt Trời / Mặt Trăng: phóng to / đúng cỡ thật. */
const ENLARGED_DISC_PX = 17
const TRUE_DISC_PX = 2.2
const HILL_HEIGHT = 0.016
const MOON_TEXTURE_WIDTH = 2048
/** Cực Bắc Mặt Trăng ≈ cực hoàng đạo (lệch 1,5°), xích đạo J2000. */
const ECLIPTIC_POLE = [0, -Math.sin(23.4392911 * RAD), Math.cos(23.4392911 * RAD)]

/** [xích kinh, xích vĩ, cấp sao, B−V]. */
export type StarRow = readonly [number, number, number, number]

export interface SkyRenderInput {
  stars: boolean
  labels: boolean
  /** Tên hướng ở chân trời (giao diện đang hiện). */
  directions: boolean
  enlarged: boolean
}

const _m4 = new Matrix4()
const _q = new Quaternion()
const _x = new Vector3()
const _y = new Vector3()
const _z = new Vector3()
const _p = new Vector3()

function fullscreenTriangle(): BufferGeometry {
  const g = new BufferGeometry()
  g.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  )
  return g
}

interface PointData {
  positions: Float32Array
  colors: Float32Array
  mags: Float32Array
}

const emptyPoints = (n: number): PointData => ({
  positions: new Float32Array(n * 3),
  colors: new Float32Array(n * 3),
  mags: new Float32Array(n),
})

function pointGeometry({ positions, colors, mags }: PointData) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(positions, 3))
  g.setAttribute('color', new BufferAttribute(colors, 3))
  g.setAttribute('aMag', new BufferAttribute(mags, 1))
  return g
}

/** Nhiệt độ từ chỉ số màu B−V (công thức Ballesteros). */
export function teffFromBv(bv: number): number {
  const x = 0.92 * Math.min(2, Math.max(-0.4, bv))
  return 4600 * (1 / (x + 1.7) + 1 / (x + 0.62))
}

/**
 * Bầu trời nhìn từ mặt đất (không React): một lượt vẽ trước bloom. Thứ tự: Ngân Hà + khí quyển +
 * Mặt Trời + Mặt Trăng (một pass toàn màn hình), sao, hành tinh, mặt đất.
 */
export class SkyView {
  readonly scene = new Scene()
  /** Hệ tại chỗ → trục cảnh; camera đọc qua `SkySite.frame`. */
  readonly frame = new Quaternion()
  state: SkyState | null = null
  private readonly triangle = fullscreenTriangle()
  private readonly placeholder = blackPlaceholderTexture()
  /** Uniform dùng chung cho trời và đất. */
  private readonly shared = {
    uToLocal: { value: new Matrix3() },
    uTan: { value: new Vector2(1, 1) },
    uPx: { value: 0.001 },
    uSun: { value: new Vector3(0, -1, 0) },
    uSunAlt: { value: -90 },
    uSunShown: { value: 1 },
    uMoonLight: { value: 0 },
  }
  private readonly moon = {
    uSunRadius: { value: 0.005 },
    uMoon: { value: new Vector3(0, -1, 0) },
    uMoonRadius: { value: 0.005 },
    uMoonRight: { value: new Vector3(1, 0, 0) },
    uMoonUp: { value: new Vector3(0, 1, 0) },
    uMoonSun: { value: new Vector3(0, 0, 1) },
    uMoonMap: { value: this.placeholder as Texture },
    uMoonLod: { value: 0 },
    uToScene: { value: new Matrix3() },
    uMilkyMap: { value: this.placeholder as Texture },
  }
  private readonly soil = {
    uTint: { value: new Vector3(0.3, 0.33, 0.22) },
    uHills: { value: HILL_HEIGHT },
  }
  private readonly point = {
    uPixelRatio: { value: 1 },
    uLimit: { value: 6.5 },
    uZoom: { value: 1 },
    uUp: { value: new Vector3(0, 1, 0) },
    uMoonDir: { value: new Vector3(0, -1, 0) },
    uMoonRadius: { value: 0.005 },
  }
  private readonly domeMaterial = new ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: DOME_FRAG,
    uniforms: { ...this.shared, ...this.moon },
    depthTest: false,
    depthWrite: false,
  })
  private readonly groundMaterial = new ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: GROUND_FRAG,
    uniforms: { ...this.shared, ...this.soil },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  private readonly pointMaterial = new ShaderMaterial({
    vertexShader: POINT_VERT,
    fragmentShader: POINT_FRAG,
    uniforms: this.point,
    blending: AdditiveBlending,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  private readonly stars = new Points(pointGeometry(emptyPoints(0)), this.pointMaterial)
  private readonly planets = new Points(
    pointGeometry(emptyPoints(SKY_PLANETS.length)),
    this.pointMaterial,
  )

  constructor() {
    const layers = [
      new Mesh(this.triangle, this.domeMaterial),
      this.stars,
      this.planets,
      new Mesh(this.triangle, this.groundMaterial),
    ]
    layers.forEach((object, order) => {
      object.frustumCulled = false
      object.renderOrder = order
      this.scene.add(object)
    })
    const colors = this.planets.geometry.attributes.color as BufferAttribute
    SKY_PLANETS.forEach((id, i) => {
      const hex = parseInt(BODIES.find((b) => b.id === id)!.color.slice(1), 16)
      // Pha nhiều trắng: nhìn bằng mắt, màu hành tinh rất nhạt.
      const c = [hex >> 16, hex >> 8, hex].map((v) => 0.45 + ((v & 255) / 255) * 0.55)
      colors.setXYZ(i, c[0], c[1], c[2])
    })
  }

  setStars(rows: readonly StarRow[]) {
    const data = emptyPoints(rows.length)
    rows.forEach(([ra, dec, mag, bv], i) => {
      data.positions.set(raDecToScene(ra, dec), i * 3)
      data.colors.set(colorFromTeff(teffFromBv(bv)), i * 3)
      data.mags[i] = mag
    })
    this.stars.geometry.dispose()
    this.stars.geometry = pointGeometry(data)
  }

  setMilkyWay(t: Texture) {
    this.moon.uMilkyMap.value = t
  }

  setMoonTexture(t: Texture) {
    this.moon.uMoonMap.value = t
  }

  setGround(rgb: readonly [number, number, number] | null) {
    const { tint, ocean } = groundLook(rgb)
    this.soil.uTint.value.set(...tint)
    this.soil.uHills.value = ocean ? 0 : HILL_HEIGHT
  }

  /** Mỗi frame, trước camera: bầu trời lúc `ms` tại chỗ đứng. */
  update(ms: number, lat: number, lon: number) {
    const s = computeSky(ms, lat, lon)
    this.state = s
    const [x, y, z] = sceneAxes(s.frame)
    this.frame.setFromRotationMatrix(_m4.makeBasis(_x.set(...x), _y.set(...y), _z.set(...z)))

    const position = this.planets.geometry.attributes.position as BufferAttribute
    const mag = this.planets.geometry.attributes.aMag as BufferAttribute
    s.planets.forEach((p, i) => {
      position.setXYZ(i, ...equatorialToScene(p.direction))
      mag.setX(i, Math.min(p.magnitude, FAINTEST_PLANET))
    })
    position.needsUpdate = mag.needsUpdate = true
  }

  render(root: RootState, input: SkyRenderInput) {
    const { gl, camera, size } = root
    const s = this.state
    if (!s || !(camera instanceof PerspectiveCamera)) return
    const tan = Math.tan((camera.fov * RAD) / 2)
    const radPerPx = (2 * tan) / size.height
    const ratio = gl.getPixelRatio()
    const light = moonLight(s.moon.fraction, s.moon.alt)
    const apart = separationDeg(s.sun.direction, s.moon.direction)
    const minPx = input.enlarged ? ENLARGED_DISC_PX : TRUE_DISC_PX
    const sunRadius = displayRadius(s.sun.radiusDeg * RAD, radPerPx, minPx, apart)
    const moonRadius = displayRadius(s.moon.radiusDeg * RAD, radPerPx, minPx, apart)
    // Nhật thực gần kín: trời tối như chạng vạng, sao sáng hiện ra.
    const eclipse = Math.max(0, 1 - s.sunVisible / 0.06)
    const limit = limitingMagnitude(
      s.sun.alt + (Math.min(s.sun.alt, -5) - s.sun.alt) * eclipse,
      light,
    )

    const sun = localDirection(s.sun)
    const moon = localDirection(s.moon)
    const u = this.shared
    _q.copy(this.frame).invert().multiply(camera.quaternion)
    u.uToLocal.value.setFromMatrix4(_m4.makeRotationFromQuaternion(_q))
    this.moon.uToScene.value.setFromMatrix4(_m4.makeRotationFromQuaternion(this.frame))
    u.uTan.value.set(tan * camera.aspect, tan)
    u.uPx.value = radPerPx / ratio
    u.uSun.value.set(...sun)
    u.uSunAlt.value = s.sun.alt
    u.uSunShown.value = s.sunVisible
    u.uMoonLight.value = light

    const m = this.moon
    m.uSunRadius.value = sunRadius
    m.uMoonRadius.value = moonRadius
    m.uMoon.value.set(...moon)
    // Đĩa trăng: "lên" = cực Bắc của nó, "phải" = bên phải người đang nhìn nó.
    _z.set(...moon).negate()
    _y.set(...toLocal(ECLIPTIC_POLE, s.frame))
    _y.addScaledVector(_z, -_y.dot(_z)).normalize()
    _x.crossVectors(_y, _z)
    m.uMoonRight.value.copy(_x)
    m.uMoonUp.value.copy(_y)
    _p.set(...toLocal(s.moon.toSun, s.frame))
    m.uMoonSun.value.set(_p.dot(_x), _p.dot(_y), _p.dot(_z))
    const discPx = (2 * moonRadius * ratio) / radPerPx
    m.uMoonLod.value = Math.max(0, Math.log2(MOON_TEXTURE_WIDTH / 2 / Math.max(1, discPx)))

    const p = this.point
    p.uPixelRatio.value = ratio
    p.uLimit.value = limit
    p.uZoom.value = Math.min(2.2, Math.pow(Math.max(1, 60 / camera.fov), 0.3))
    p.uUp.value.set(0, 1, 0).applyQuaternion(this.frame)
    p.uMoonDir.value.set(...moon).applyQuaternion(this.frame)
    p.uMoonRadius.value = moonRadius
    this.stars.visible = input.stars

    gl.render(this.scene, camera)
    writeSkyLabels({
      state: s,
      frame: this.frame,
      camera,
      size,
      limit,
      sunPx: sunRadius / radPerPx,
      moonPx: moonRadius / radPerPx,
      ...input,
    })
  }

  dispose() {
    this.triangle.dispose()
    this.placeholder.dispose()
    this.stars.geometry.dispose()
    this.planets.geometry.dispose()
    this.domeMaterial.dispose()
    this.groundMaterial.dispose()
    this.pointMaterial.dispose()
  }
}
