import type { RootState } from '@react-three/fiber'
import {
  AmbientLight,
  Color,
  PerspectiveCamera,
  PointLight,
  Quaternion,
  Scene,
  SphereGeometry,
  Vector3,
  type LineLoop,
  type ShaderMaterial,
  type Texture,
} from 'three'
import { systemViewpoint, type SurfaceBody, type SystemNavigator } from '@/engine/camera'
import { skyBackdrop } from '@/engine/rendering'
import { directionFromLatLon, EARTH_KM, type EarthSurfaceView } from '@/features/earth-surface'
import { centuriesSinceJ2000, daysSinceJ2000 } from '../ephemeris/time'
import {
  computeSystemState,
  createSystemState,
  SOLAR_MODEL,
  type SystemBody,
  type SystemModel,
  type SystemState,
} from '../model/solarSystem'
import { blackPlaceholderTexture, colorPlaceholderTexture } from '../textures/textureLoader'
import { applyBodyColors, createBodyObjects, type BodyObjects } from './bodyObjects'
import {
  createOrbitLine,
  setOrbitLineColor,
  updateMoonOrbit,
  updatePlanetOrbit,
} from './orbitLines'
import { placeLocationPin } from './locationPin'
import { SystemMarkers } from './SystemMarkers'

/** Tốc độ chuyển thang kích thước (phần/giây): ~0,7 s từ thật sang phóng đại. */
const EXAGGERATION_RATE = 1.4
/** Tính lại elip quỹ đạo hành tinh khi thời gian lệch quá nửa năm (phần tử đổi rất chậm). */
const PLANET_ORBIT_REFRESH_CENTURIES = 0.005
/** Tốc độ hiện / ẩn cảnh hệ khi chuyển thang (phần/giây). */
const BLEND_RATE = 2
/** Tốc độ trôi lớp mây Trái Đất theo hướng Đông (vòng/ngày mô phỏng). */
const CLOUD_DRIFT_PER_DAY = 0.012

export interface SystemRenderInput {
  orbits: boolean
  labels: boolean
  starGlow: boolean
  atmosphereGlow: boolean
  selectedId: string | null
  hoveredId: string | null
  /** Bề mặt Trái Đất chi tiết: ngưỡng chia ô (px mỗi texel); null = tắt. */
  earthTexelPx: number | null
  /** 0 → 1: thời gian trôi quá nhanh, giữ ánh sáng mặt đất ổn định. */
  steadyLight: number
  /** Điểm cần đánh dấu trên Trái Đất (độ); null = không có. */
  pin: { lat: number; lon: number } | null
}

/** Vật thể của một thiên thể trong cảnh, giữ lại giữa các lần đổi mô hình nếu `signature` không đổi. */
interface Slot {
  body: SystemBody
  objects: BodyObjects
  line: LineLoop | null
  signature: string
}

/**
 * Những gì buộc phải dựng lại vật thể (loại, texture, khí quyển, vành, kích thước vành).
 * Màu và quầng không nằm đây: đổi tại chỗ (`applyBodyColors`, quầng đọc mỗi frame).
 */
function signature(b: SystemBody): string {
  const rings = b.planet?.rings
  return [
    b.kind,
    b.created ? 1 : 0,
    b.planet?.texture ?? '',
    b.planet?.atmosphere ? 1 : 0,
    rings
      ? `${(rings.innerKm / b.planet!.radiusKm).toFixed(3)}:${(rings.outerKm / b.planet!.radiusKm).toFixed(3)}`
      : '',
  ].join('|')
}

const _sun = new Vector3()
const _frame = new Quaternion()
const _spin = new Quaternion()
const _toLocal = new Quaternion()
const _camLocal = new Vector3()
const _sunLocal = new Vector3()
const _lookLocal = new Quaternion()
const _Y = new Vector3(0, 1, 0)
const _pin = new Vector3()
const _toCamera = new Vector3()

/**
 * Cảnh của hệ sao đang vào (Hệ Mặt Trời hoặc hệ tự tạo; không React): mesh, ánh sáng, quỹ đạo,
 * marker. Floating origin: camera ở gốc, mọi vật đặt theo (vị trí − vị trí camera) tính bằng
 * float64 → không rung khi ở sát bề mặt. `setModel` đổi hệ / đối tượng: chỉ dựng lại thiên thể
 * thay đổi.
 */
export class SolarSystemView {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(60, 1, 1e-7, 1e7)
  readonly markers = new SystemMarkers()
  readonly navigator: SystemNavigator
  /** Gọi khi cần texture chưa có (texture bề mặt của hành tinh tự tạo sinh khi dùng lần đầu). */
  private onNeedTexture: (key: string) => void = () => {}
  /** Bề mặt chi tiết của Trái Đất (gắn khi có WebGL; không có thì chỉ dùng quả cầu). */
  private earthSurface: EarthSurfaceView | null = null
  private readonly earthBody: SurfaceBody = {
    frame: (out) => this.earthFrame(out),
    heightAt: (lat, lon) => (this.earthSurface?.heightAt(lat, lon) ?? 0) / EARTH_KM,
  }
  /** Cho phép xuống mặt đất (theo cài đặt "Trái Đất chi tiết"). */
  private surfaceEnabled = true
  model: SystemModel = SOLAR_MODEL
  state: SystemState = createSystemState()
  private exaggeration = 1
  private readonly sphere = new SphereGeometry(1, 64, 32)
  private readonly placeholders = new Map<string, Texture>()
  private readonly blackPlaceholder = blackPlaceholderTexture()
  private readonly ringPlaceholder = colorPlaceholderTexture('#c9b591', 120)
  private readonly textures = new Map<string, Texture>()
  private slots: Slot[] = []
  private readonly light = new PointLight(0xffffff, 3.2, 0, 0)
  private relative = new Float64Array(0)
  private planetOrbitT = NaN
  private moonOrbitKey = ''
  private simDays = 0
  private lastDelta = 0

  constructor() {
    this.scene.add(this.light, new AmbientLight(0xffffff, 0.035))
    this.setModel(SOLAR_MODEL)
    this.navigator = {
      bodyPosition: (id, out) => {
        const i = this.model.index.get(id)
        if (i === undefined) return false
        const p = this.state.positions
        out.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])
        return true
      },
      bodyRadius: (id) => {
        const i = this.model.index.get(id)
        return i === undefined ? 0 : this.state.radii[i]
      },
      // Sao: xa hơn để thấy quầng; hành tinh có vành: đủ xa để thấy trọn vành.
      focusDistance: (id) => {
        const i = this.model.index.get(id)
        const b = i === undefined ? undefined : this.model.bodies[i]
        const k = b?.kind === 'sun' ? 8 : b?.planet?.rings ? 7 : 4
        return this.navigator.bodyRadius(id) * k
      },
      surface: (id) =>
        id === 'earth' && this.surfaceEnabled && this.earthSurface && this.model.index.has('earth')
          ? this.earthBody
          : null,
      hostId: () => this.model.hostId,
    }
  }

  attachEarthSurface(surface: EarthSurfaceView | null) {
    this.earthSurface = surface
  }

  setTextureRequester(fn: (key: string) => void) {
    this.onNeedTexture = fn
  }

  /** Khoá texture của mô hình hiện tại (mỗi khoá một lần). */
  textureKeys(): string[] {
    const keys = new Set<string>()
    for (const s of this.slots) {
      if (s.objects.textureKey) keys.add(s.objects.textureKey)
      if (s.objects.extraTextureKeys) {
        for (const k of s.objects.extraTextureKeys) keys.add(k)
      }
      if (s.objects.ringTextureKey) keys.add(s.objects.ringTextureKey)
    }
    return [...keys]
  }

  setTexture(key: string, texture: Texture) {
    this.textures.set(key, texture)
    for (const s of this.slots) this.applyTexture(s.objects, key, texture)
  }

  /** Đổi hệ / danh sách thiên thể. Thiên thể cùng id và cùng `signature` giữ nguyên vật thể. */
  setModel(model: SystemModel) {
    const old = new Map(this.slots.map((s) => [s.body.id, s]))
    this.slots = model.bodies.map((body) => {
      const sig = signature(body)
      const prev = old.get(body.id)
      if (prev && prev.signature === sig) {
        old.delete(body.id)
        if (prev.body !== body) {
          applyBodyColors(prev.objects, body)
          if (prev.line) setOrbitLineColor(prev.line, body)
        }
        return { ...prev, body }
      }
      return this.createSlot(body, sig)
    })
    for (const s of old.values()) this.disposeSlot(s)
    this.model = model
    if (this.state.radii.length !== model.bodies.length) {
      this.state = createSystemState(model.bodies.length)
    }
    if (this.relative.length !== model.bodies.length * 3) {
      this.relative = new Float64Array(model.bodies.length * 3)
    }
    this.markers.setBodies(model.bodies)
    this.planetOrbitT = NaN
    this.moonOrbitKey = ''
    const host = model.bodies[0].created
    this.light.color.set(
      host
        ? new Color(host.tint).lerp(new Color('#ffffff'), host.lightWhiteness ?? 0.5)
        : new Color('#ffffff'),
    )
  }

  /** Mỗi frame, trước camera: vị trí theo thời gian mô phỏng, thang kích thước, quỹ đạo. */
  update(ms: number, delta: number, exaggerated: boolean, surfaceEnabled = true) {
    this.lastDelta = delta
    this.surfaceEnabled = surfaceEnabled
    const target = exaggerated ? 1 : 0
    const step = EXAGGERATION_RATE * delta
    this.exaggeration += Math.max(-step, Math.min(step, target - this.exaggeration))
    computeSystemState(ms, this.exaggeration, this.state, this.model)

    const vp = systemViewpoint
    vp.blend = Math.max(0, Math.min(1, vp.blend + (vp.active ? 1 : -1) * BLEND_RATE * delta))
    if (vp.blend <= 0) return

    const bodies = this.model.bodies
    const T = centuriesSinceJ2000(ms)
    if (!(Math.abs(T - this.planetOrbitT) < PLANET_ORBIT_REFRESH_CENTURIES)) {
      this.planetOrbitT = T
      this.slots.forEach((s) => {
        if (s.body.kind === 'planet') updatePlanetOrbit(s.line!, s.body, T)
      })
    }
    const d = daysSinceJ2000(ms)
    this.simDays = d
    const key = `${Math.round(d * 4)}|${this.exaggeration.toFixed(3)}`
    if (key !== this.moonOrbitKey) {
      this.moonOrbitKey = key
      this.slots.forEach((s) => {
        if (s.body.kind === 'moon') {
          updateMoonOrbit(s.line!, s.body, bodies[s.body.parentIndex], d, this.exaggeration)
        }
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

    this.slots.forEach(({ body: b, objects: o }, i) => {
      const rx = pos[i * 3] - cam.x
      const ry = pos[i * 3 + 1] - cam.y
      const rz = pos[i * 3 + 2] - cam.z
      this.relative[i * 3] = rx
      this.relative[i * 3 + 1] = ry
      this.relative[i * 3 + 2] = rz
      const r = radii[i]
      o.group.position.set(rx, ry, rz)
      o.spin.scale.setScalar(r)
      if (b.kind !== 'moon') o.spin.rotation.y = this.state.spin[i]
      o.atmosphere?.scale.setScalar(r * 1.035)
      o.rings?.scale.setScalar(r)
      if (o.glow) {
        o.glow.visible = input.starGlow
        if (input.starGlow) {
          const dist = Math.hypot(rx, ry, rz)
          const glow = b.created?.glow
          const k = glow === undefined ? 1 : 0.35 + glow * 1.3
          const px = Math.max(((r * pxPerUnit) / dist) * 5 * k, 70 * k)
          o.glow.scale.setScalar(
            (2 * px * Math.tan((this.camera.fov * Math.PI) / 360)) / size.height,
          )
          o.glow.material.opacity = vp.blend
        }
      }
    })

    // Ánh sáng, khí quyển và shader ngày/đêm/mây Trái Đất theo vị trí sao chủ (chỉ số 0).
    _sun.set(this.relative[0], this.relative[1], this.relative[2])
    this.light.position.copy(_sun)
    const cloudOffset = (((-this.simDays * CLOUD_DRIFT_PER_DAY) % 1) + 1) % 1
    for (const { objects } of this.slots) {
      if (objects.isEarthShader) {
        const u = (objects.material as ShaderMaterial).uniforms
        ;(u.uSunDir.value as Vector3).copy(_sun).sub(objects.group.position).normalize()
        u.uCloudOffset.value = cloudOffset
      }
      const atm = objects.atmosphere
      if (!atm) continue
      atm.visible = input.atmosphereGlow
      if (!input.atmosphereGlow) continue
      atm.material.uniforms.uSunDir.value.copy(_sun).sub(objects.group.position).normalize()
      atm.material.uniforms.uOpacity.value = vp.blend
    }

    this.placeOrbitLines(input.orbits, pxPerUnit, vp.blend)
    const onSurface = this.updateEarthSurface(input, size.height, cloudOffset)

    this.writeShade(onSurface)

    const sky = onSurface ? skyBackdrop() : null
    const fade = sky?.fade() ?? 0
    if (fade < 1) {
      gl.clearDepth()
      gl.render(this.scene, this.camera)
    }
    if (fade > 0) sky!.render(rootState)
    // Trái Đất ở gần là vật gần nhất: vẽ đè sau cùng trong cảnh riêng của nó.
    if (onSurface) this.earthSurface!.render(1 - fade)

    this.markers.update(rootState, this.camera, this.lastDelta, {
      relative: this.relative,
      radii,
      blend: vp.blend,
      labels: input.labels,
      selectedId: input.selectedId,
      hoveredId: input.hoveredId,
      occluder: onSurface ? this.model.index.get('earth')! : -1,
    })
    this.placePin(input.pin, size, pxPerUnit)
  }

  /** Báo cho marker thiên hà biết mảng trời đang bị Trái Đất che. */
  private writeShade(onSurface: boolean) {
    systemViewpoint.shadeCos = 2
    if (!onSurface) return
    const i = this.model.index.get('earth')!
    const rel = this.relative
    const d = _toCamera.set(rel[i * 3], rel[i * 3 + 1], rel[i * 3 + 2]).length()
    const sin = Math.min(1, this.state.radii[i] / d)
    systemViewpoint.shadeDirection.copy(_toCamera).divideScalar(d)
    systemViewpoint.shadeCos = Math.sqrt(1 - sin * sin)
  }

  /** Chiếu điểm đánh dấu trên mặt đất ra màn hình; khuất sau đường chân trời hoặc quá xa thì ẩn. */
  private placePin(pin: SystemRenderInput['pin'], size: RootState['size'], pxPerUnit: number) {
    const i = pin ? this.model.index.get('earth') : undefined
    if (!pin || i === undefined || !this.slots[i].objects.isEarthShader) {
      placeLocationPin(null)
      return
    }
    const r = this.state.radii[i]
    const rel = this.relative
    const height = this.earthBody.heightAt(pin.lat, pin.lon)
    this.earthFrame(_frame)
    directionFromLatLon((pin.lat * Math.PI) / 180, (pin.lon * Math.PI) / 180, _pin)
    _pin.applyQuaternion(_frame)
    _toCamera.set(-rel[i * 3], -rel[i * 3 + 1], -rel[i * 3 + 2])
    const discPx = (r * pxPerUnit) / _toCamera.length()
    const above = _toCamera.dot(_pin) > r * (1 + height)
    _pin
      .multiplyScalar(r * (1 + height))
      .sub(_toCamera)
      .project(this.camera)
    const onScreen = _pin.z < 1 && Math.abs(_pin.x) < 1.1 && Math.abs(_pin.y) < 1.1
    placeLocationPin(
      above && onScreen && discPx > 30
        ? {
            x: size.left + ((_pin.x + 1) / 2) * size.width,
            y: size.top + ((1 - _pin.y) / 2) * size.height,
          }
        : null,
    )
  }

  /** Hệ gắn với Trái Đất → trục cảnh, theo góc quay của frame hiện tại. */
  private earthFrame(out: Quaternion) {
    const i = this.model.index.get('earth')!
    out
      .copy(this.slots[i].objects.tilt.quaternion)
      .multiply(_spin.setFromAxisAngle(_Y, this.state.spin[i]))
  }

  /**
   * Ở gần Trái Đất: thay quả cầu + khí quyển bằng bề mặt nhiều mức chi tiết. Trả về true nếu frame
   * này vẽ bề mặt đó.
   */
  private updateEarthSurface(
    input: SystemRenderInput,
    heightPx: number,
    cloudOffset: number,
  ): boolean {
    const i = this.model.index.get('earth')
    const surface = this.earthSurface
    if (!surface) return false
    const objects = i === undefined ? undefined : this.slots[i].objects
    if (i === undefined || !objects?.isEarthShader) {
      surface.deactivate()
      return false
    }
    const rel = this.relative
    const k = EARTH_KM / this.state.radii[i]
    _camLocal.set(-rel[i * 3], -rel[i * 3 + 1], -rel[i * 3 + 2]).multiplyScalar(k)
    const show = input.earthTexelPx !== null && surface.shouldShow(_camLocal.length() / EARTH_KM)
    objects.spin.visible = !show
    if (!show) {
      surface.deactivate()
      return false
    }
    if (objects.atmosphere) objects.atmosphere.visible = false
    this.earthFrame(_frame)
    _toLocal.copy(_frame).invert()
    const u = (objects.material as ShaderMaterial).uniforms
    surface.update({
      position: _camLocal.applyQuaternion(_toLocal),
      quaternion: _lookLocal.copy(_toLocal).multiply(this.camera.quaternion).normalize(),
      fov: this.camera.fov,
      aspect: this.camera.aspect,
      heightPx,
      sun: _sunLocal.copy(u.uSunDir.value as Vector3).applyQuaternion(_toLocal),
      cloudOffset,
      base: {
        day: u.uDayMap.value as Texture,
        night: u.uNightMap.value as Texture,
        clouds: u.uCloudsMap.value as Texture,
      },
      atmosphere: input.atmosphereGlow,
      maxTexelPx: input.earthTexelPx!,
      steadyLight: input.steadyLight,
    })
    return true
  }

  /** Lượt vẽ đè (sau bloom): marker. */
  renderMarkers({ gl }: RootState) {
    gl.setRenderTarget(null)
    gl.clearDepth()
    gl.render(this.markers.scene, this.camera)
  }

  dispose() {
    this.earthSurface?.dispose()
    this.earthSurface = null
    this.sphere.dispose()
    this.blackPlaceholder.dispose()
    this.ringPlaceholder.dispose()
    for (const t of this.placeholders.values()) t.dispose()
    this.placeholders.clear()
    for (const t of this.textures.values()) t.dispose()
    this.textures.clear()
    this.markers.dispose()
    for (const s of this.slots) this.disposeSlot(s)
    this.slots = []
  }

  private getPlaceholder(body: SystemBody): Texture {
    // Vật thể tự tạo và vệ tinh ngoài đã tô màu qua `material.color` → dùng nền xám tránh tối kép.
    const hex =
      body.created || (body.kind === 'moon' && body.id !== 'moon') ? '#808080' : body.color
    let t = this.placeholders.get(hex)
    if (!t) {
      t = colorPlaceholderTexture(hex)
      this.placeholders.set(hex, t)
    }
    return t
  }

  private createSlot(body: SystemBody, sig: string): Slot {
    const objects = createBodyObjects(
      body,
      this.sphere,
      this.getPlaceholder(body),
      this.blackPlaceholder,
      this.ringPlaceholder,
    )
    this.scene.add(objects.group)
    const needed = [
      objects.textureKey,
      ...(objects.extraTextureKeys ?? []),
      objects.ringTextureKey ?? null,
    ]
    for (const key of needed) {
      if (!key) continue
      const t = this.textures.get(key)
      if (t) this.applyTexture(objects, key, t)
      else this.onNeedTexture(key)
    }
    let line: LineLoop | null = null
    if (body.kind !== 'sun') {
      line = createOrbitLine(body)
      this.scene.add(line)
    }
    return { body, objects, line, signature: sig }
  }

  private applyTexture(o: BodyObjects, key: string, texture: Texture) {
    if (o.isEarthShader) {
      const u = (o.material as ShaderMaterial).uniforms
      if (key === 'earth') u.uDayMap.value = texture
      else if (key === 'earth-night') u.uNightMap.value = texture
      else if (key === 'earth-clouds') u.uCloudsMap.value = texture
      return
    }
    if (o.textureKey === key && 'map' in o.material) {
      o.material.map = texture
      o.material.needsUpdate = false
    }
    if (o.ringTextureKey === key && o.rings) o.rings.material.map = texture
  }

  private disposeSlot({ objects: o, line }: Slot) {
    this.scene.remove(o.group)
    o.material.dispose()
    o.atmosphere?.material.dispose()
    o.rings?.geometry.dispose()
    o.rings?.material.dispose()
    o.glow?.material.map?.dispose()
    o.glow?.material.dispose()
    if (line) {
      this.scene.remove(line)
      line.geometry.dispose()
      ;(line.material as { dispose?: () => void }).dispose?.()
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
   * Quỹ đạo hành tinh: quanh sao chủ. Quỹ đạo vệ tinh: quanh hành tinh mẹ, chỉ hiện khi đủ lớn
   * trên màn hình (nhìn từ xa chỉ là một chấm rối).
   */
  private placeOrbitLines(visible: boolean, pxPerUnit: number, blend: number) {
    const rel = this.relative
    this.slots.forEach(({ body: b, line }, i) => {
      if (!line) return
      const material = line.material as { opacity: number }
      const base = b.kind === 'planet' ? 0.38 : 0.3
      if (b.kind === 'planet') {
        line.position.set(rel[0], rel[1], rel[2])
        line.visible = visible
        material.opacity = base * blend
        return
      }
      const p = b.parentIndex
      const px = rel[p * 3]
      const py = rel[p * 3 + 1]
      const pz = rel[p * 3 + 2]
      line.position.set(px, py, pz)
      const dx = rel[i * 3] - px
      const dy = rel[i * 3 + 1] - py
      const dz = rel[i * 3 + 2] - pz
      const orbitPx = (Math.hypot(dx, dy, dz) * pxPerUnit) / Math.max(Math.hypot(px, py, pz), 1e-12)
      const fade = Math.min(1, Math.max(0, (orbitPx - 20) / 30))
      line.visible = visible && fade > 0
      material.opacity = base * blend * fade
    })
  }
}
