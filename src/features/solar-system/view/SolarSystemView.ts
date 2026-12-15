import type { RootState } from '@react-three/fiber'
import {
  AmbientLight,
  PerspectiveCamera,
  PointLight,
  Scene,
  SphereGeometry,
  Vector3,
  type LineLoop,
  type Texture,
} from 'three'
import { systemViewpoint, type SystemNavigator } from '@/engine/camera'
import { centuriesSinceJ2000, daysSinceJ2000 } from '../ephemeris/time'
import { BODIES, BODY_INDEX, computeSystemState, createSystemState } from '../model/solarSystem'
import { placeholderTexture } from '../textures/textureLoader'
import { createBodyObjects, type BodyObjects } from './bodyObjects'
import { createOrbitLine, updateMoonOrbit, updatePlanetOrbit } from './orbitLines'
import { SystemMarkers } from './SystemMarkers'

/** Tốc độ chuyển thang kích thước (phần/giây): ~0,7 s từ thật sang phóng đại. */
const EXAGGERATION_RATE = 1.4
/** Tính lại elip quỹ đạo hành tinh khi thời gian lệch quá nửa năm (phần tử đổi rất chậm). */
const PLANET_ORBIT_REFRESH_CENTURIES = 0.005
/** Tốc độ hiện / ẩn cảnh hệ khi chuyển thang (phần/giây). */
const BLEND_RATE = 2

export interface SystemRenderInput {
  orbits: boolean
  labels: boolean
  selectedId: string | null
  hoveredId: string | null
}

const _sun = new Vector3()

/**
 * Cảnh Hệ Mặt Trời (không React): mesh, ánh sáng, quỹ đạo, marker. Floating origin: camera ở gốc,
 * mọi vật đặt theo (vị trí − vị trí camera) tính bằng float64 → không rung khi ở sát bề mặt.
 */
export class SolarSystemView {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(60, 1, 1e-7, 1e7)
  readonly markers = new SystemMarkers()
  readonly state = createSystemState()
  readonly navigator: SystemNavigator
  private exaggeration = 1
  private readonly sphere = new SphereGeometry(1, 64, 32)
  private readonly placeholder = placeholderTexture()
  private readonly objects: BodyObjects[]
  private readonly orbitLines: (LineLoop | null)[]
  private readonly light = new PointLight(0xffffff, 3.2, 0, 0)
  private readonly relative = new Float64Array(BODIES.length * 3)
  private planetOrbitT = NaN
  private moonOrbitKey = ''
  private lastDelta = 0

  constructor() {
    this.objects = BODIES.map((b) => createBodyObjects(b, this.sphere, this.placeholder))
    this.objects.forEach((o) => this.scene.add(o.group))
    this.orbitLines = BODIES.map((b) => {
      if (b.kind === 'sun') return null
      const line = createOrbitLine(b)
      this.scene.add(line)
      return line
    })
    this.scene.add(this.light, new AmbientLight(0xffffff, 0.035))
    this.navigator = {
      bodyPosition: (id, out) => {
        const i = BODY_INDEX.get(id)
        if (i === undefined) return false
        const p = this.state.positions
        out.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])
        return true
      },
      bodyRadius: (id) => {
        const i = BODY_INDEX.get(id)
        return i === undefined ? 0 : this.state.radii[i]
      },
      // Mặt Trời: xa hơn để thấy quầng; Sao Thổ: đủ xa để thấy trọn vành.
      focusDistance: (id) =>
        this.navigator.bodyRadius(id) * (id === 'sun' ? 8 : id === 'saturn' ? 7 : 4),
    }
  }

  /** Khoá texture cần sinh (mỗi khoá một lần). */
  textureKeys(): string[] {
    const keys = new Set(this.objects.map((o) => o.textureKey).filter((k): k is string => !!k))
    return [...keys, 'saturn-rings']
  }

  setTexture(key: string, texture: Texture) {
    for (const o of this.objects) {
      if (o.textureKey === key) {
        o.material.map = texture
        o.material.needsUpdate = false
      }
      if (key === 'saturn-rings' && o.rings) o.rings.material.map = texture
    }
  }

  /** Mỗi frame, trước camera: vị trí theo thời gian mô phỏng, thang kích thước, quỹ đạo. */
  update(ms: number, delta: number, exaggerated: boolean) {
    this.lastDelta = delta
    const target = exaggerated ? 1 : 0
    const step = EXAGGERATION_RATE * delta
    this.exaggeration += Math.max(-step, Math.min(step, target - this.exaggeration))
    computeSystemState(ms, this.exaggeration, this.state)

    const vp = systemViewpoint
    vp.blend = Math.max(0, Math.min(1, vp.blend + (vp.active ? 1 : -1) * BLEND_RATE * delta))
    if (vp.blend <= 0) return

    const T = centuriesSinceJ2000(ms)
    if (!(Math.abs(T - this.planetOrbitT) < PLANET_ORBIT_REFRESH_CENTURIES)) {
      this.planetOrbitT = T
      BODIES.forEach((b, i) => {
        if (b.kind === 'planet') updatePlanetOrbit(this.orbitLines[i]!, b, T)
      })
    }
    const d = daysSinceJ2000(ms)
    const key = `${Math.round(d * 4)}|${this.exaggeration.toFixed(3)}`
    if (key !== this.moonOrbitKey) {
      this.moonOrbitKey = key
      BODIES.forEach((b, i) => {
        if (b.kind === 'moon') updateMoonOrbit(this.orbitLines[i]!, b, d, this.exaggeration)
      })
    }
  }

  /** Bật ít nhất một phần: cảnh hệ đang hiện hoặc đang mờ dần. */
  isVisible(): boolean {
    return systemViewpoint.blend > 0
  }

  /** Lượt vẽ cảnh (trước bloom). */
  render(rootState: RootState, input: SystemRenderInput) {
    const { gl, camera: main, size } = rootState
    const vp = systemViewpoint
    this.syncCamera(main, size.width / size.height)
    const cam = vp.position
    const pos = this.state.positions
    const radii = this.state.radii
    const pxPerUnit = size.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360))

    BODIES.forEach((b, i) => {
      const rx = pos[i * 3] - cam.x
      const ry = pos[i * 3 + 1] - cam.y
      const rz = pos[i * 3 + 2] - cam.z
      this.relative[i * 3] = rx
      this.relative[i * 3 + 1] = ry
      this.relative[i * 3 + 2] = rz
      const o = this.objects[i]
      const r = radii[i]
      o.group.position.set(rx, ry, rz)
      o.spin.scale.setScalar(r)
      if (b.kind !== 'moon') o.spin.rotation.y = this.state.spin[i]
      o.atmosphere?.scale.setScalar(r * 1.035)
      o.rings?.scale.setScalar(r)
      if (o.glow) {
        const dist = Math.hypot(rx, ry, rz)
        const px = Math.max(((r * pxPerUnit) / dist) * 5, 70)
        o.glow.scale.setScalar((2 * px * Math.tan((this.camera.fov * Math.PI) / 360)) / size.height)
        o.glow.material.opacity = vp.blend
      }
    })

    // Ánh sáng và khí quyển theo vị trí Mặt Trời (tương đối camera).
    const s = BODY_INDEX.get('sun')!
    _sun.set(this.relative[s * 3], this.relative[s * 3 + 1], this.relative[s * 3 + 2])
    this.light.position.copy(_sun)
    BODIES.forEach((_, i) => {
      const atm = this.objects[i].atmosphere
      if (!atm) return
      atm.material.uniforms.uSunDir.value.copy(_sun).sub(this.objects[i].group.position).normalize()
      atm.material.uniforms.uOpacity.value = vp.blend
    })

    this.placeOrbitLines(input.orbits, pxPerUnit, vp.blend)

    gl.clearDepth()
    gl.render(this.scene, this.camera)

    this.markers.update(rootState, this.camera, this.lastDelta, {
      relative: this.relative,
      radii,
      blend: vp.blend,
      labels: input.labels,
      selectedId: input.selectedId,
      hoveredId: input.hoveredId,
    })
  }

  /** Lượt vẽ đè (sau bloom): marker. */
  renderMarkers({ gl }: RootState) {
    gl.setRenderTarget(null)
    gl.clearDepth()
    gl.render(this.markers.scene, this.camera)
  }

  dispose() {
    this.sphere.dispose()
    this.placeholder.dispose()
    this.markers.dispose()
    for (const o of this.objects) {
      o.material.dispose()
      o.atmosphere?.material.dispose()
      o.rings?.geometry.dispose()
      o.rings?.material.dispose()
      o.glow?.material.map?.dispose()
      o.glow?.material.dispose()
    }
    for (const l of this.orbitLines) {
      l?.geometry.dispose()
      ;(l?.material as { dispose?: () => void } | undefined)?.dispose?.()
    }
  }

  private syncCamera(main: RootState['camera'], aspect: number) {
    const fov = main instanceof PerspectiveCamera ? main.fov : 60
    if (this.camera.fov !== fov || this.camera.aspect !== aspect) {
      this.camera.fov = fov
      this.camera.aspect = aspect
      this.camera.updateProjectionMatrix()
    }
    this.camera.position.set(0, 0, 0)
    this.camera.quaternion.copy(systemViewpoint.quaternion)
    this.camera.updateMatrixWorld(true)
  }

  /**
   * Quỹ đạo hành tinh: quanh Mặt Trời. Quỹ đạo vệ tinh: quanh hành tinh mẹ, chỉ hiện khi đủ lớn
   * trên màn hình (nhìn từ xa chỉ là một chấm rối).
   */
  private placeOrbitLines(visible: boolean, pxPerUnit: number, blend: number) {
    const s = BODY_INDEX.get('sun')!
    BODIES.forEach((b, i) => {
      const line = this.orbitLines[i]
      if (!line) return
      const material = line.material as { opacity: number }
      const base = b.kind === 'planet' ? 0.38 : 0.3
      if (b.kind === 'planet') {
        line.position.set(this.relative[s * 3], this.relative[s * 3 + 1], this.relative[s * 3 + 2])
        line.visible = visible
        material.opacity = base * blend
        return
      }
      const p = b.parentIndex
      const px = this.relative[p * 3]
      const py = this.relative[p * 3 + 1]
      const pz = this.relative[p * 3 + 2]
      line.position.set(px, py, pz)
      const dx = this.relative[i * 3] - px
      const dy = this.relative[i * 3 + 1] - py
      const dz = this.relative[i * 3 + 2] - pz
      const orbitPx = (Math.hypot(dx, dy, dz) * pxPerUnit) / Math.max(Math.hypot(px, py, pz), 1e-12)
      const fade = Math.min(1, Math.max(0, (orbitPx - 20) / 30))
      line.visible = visible && fade > 0
      material.opacity = base * blend * fade
    })
  }
}
