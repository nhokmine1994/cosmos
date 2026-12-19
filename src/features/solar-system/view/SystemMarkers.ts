import type { RootState } from '@react-three/fiber'
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  PerspectiveCamera,
  Points,
  Scene,
  Sphere,
  Vector3,
} from 'three'
import { createMarkerMaterial, MARKER_SHAPE } from '@/engine/rendering/markers'
import { createElementRegistry } from '@/utils/elementRegistry'
import type { LabelCandidate } from '@/utils/screen/labelLayout'
import type { ScreenCandidate } from '@/utils/screen/picking'
import { placeLabels } from '@/utils/screen/placeLabels'
import type { SystemBody } from '../model/solarSystem'

/** Nhãn DOM của thiên thể Hệ Mặt Trời. */
export const systemLabels = createElementRegistry()

const MARKER_PX = { sun: 12, planet: 9, moon: 6 } as const
const LABEL_CHAR_PX = 7
const LABEL_HEIGHT_PX = 18
const _v = new Vector3()
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export interface SystemMarkerInput {
  /** Vị trí hiển thị tương đối camera (AU, float64), theo thứ tự thiên thể của mô hình. */
  relative: Float64Array
  radii: Float64Array
  /** Mức hiện của cảnh hệ (0–1). */
  blend: number
  labels: boolean
  selectedId: string | null
  hoveredId: string | null
  /** Thiên thể che khuất những gì ở sau nó (Trái Đất khi camera ở sát mặt đất); −1 = không. */
  occluder: number
}

/** Tia từ camera tới điểm (x, y, z) có bị quả cầu tâm (cx, cy, cz) bán kính r chặn trước đó không. */
export function isOccluded(
  x: number,
  y: number,
  z: number,
  cx: number,
  cy: number,
  cz: number,
  r: number,
): boolean {
  const d = Math.hypot(x, y, z)
  const along = (x * cx + y * cy + z * cz) / d
  if (along <= 0 || along > d) return false
  return cx * cx + cy * cy + cz * cz - along * along < r * r
}

/**
 * Marker + nhãn + ứng viên chọn cho thiên thể Hệ Mặt Trời. Marker mờ đi khi quả cầu đã đủ lớn
 * trên màn hình; marker vệ tinh ẩn khi còn dính vào hành tinh mẹ (nhìn từ xa).
 */
export class SystemMarkers {
  readonly scene = new Scene()
  candidates: ScreenCandidate[] = []
  private geometry = new BufferGeometry()
  private readonly material = createMarkerMaterial()
  private readonly points = new Points(this.geometry, this.material)
  private bodies: readonly SystemBody[] = []

  constructor() {
    this.points.frustumCulled = false
    this.scene.add(this.points)
  }

  /** Đổi danh sách thiên thể (đổi hệ / đối tượng tự tạo): dựng lại buffer (vài chục điểm). */
  setBodies(bodies: readonly SystemBody[]) {
    this.bodies = bodies
    const n = bodies.length
    const colors = new Float32Array((n + 2) * 3)
    const shapes = new Float32Array(n + 2).fill(MARKER_SHAPE.planet)
    const c = new Color()
    bodies.forEach((b, i) => {
      colors.set(c.set(b.color).toArray(), i * 3)
      if (b.kind === 'sun') shapes[i] = MARKER_SHAPE.star
    })
    shapes[n] = MARKER_SHAPE.selection
    shapes[n + 1] = MARKER_SHAPE.hover
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array((n + 2) * 3), 3))
    g.setAttribute('aColor', new BufferAttribute(colors, 3))
    g.setAttribute('aShape', new BufferAttribute(shapes, 1))
    g.setAttribute('aSize', new BufferAttribute(new Float32Array(n + 2), 1))
    g.setAttribute('aAlpha', new BufferAttribute(new Float32Array(n + 2), 1))
    // Vị trí đổi mỗi frame: đặt sẵn khối bao để three không tự tính (khi sắp xếp vật trong suốt).
    g.boundingSphere = new Sphere(new Vector3(), Number.MAX_VALUE)
    this.geometry.dispose()
    this.geometry = g
    this.points.geometry = g
  }

  update({ size, gl }: RootState, camera: PerspectiveCamera, delta: number, s: SystemMarkerInput) {
    const bodies = this.bodies
    const n = bodies.length
    const pos = this.geometry.attributes.position as BufferAttribute
    const sizes = this.geometry.attributes.aSize as BufferAttribute
    const alphas = this.geometry.attributes.aAlpha as BufferAttribute
    const pxPerUnit = size.height / (2 * Math.tan((camera.fov * Math.PI) / 360))
    const screen = new Float64Array(n * 3) // x, y, radiusPx (NaN = sau camera)

    for (let i = 0; i < n; i++) {
      const x = s.relative[i * 3]
      const y = s.relative[i * 3 + 1]
      const z = s.relative[i * 3 + 2]
      // Frame đầu sau khi đổi hệ: vị trí chưa tính xong (NaN) → ẩn, không đẩy NaN vào buffer.
      if (!Number.isFinite(x + y + z)) {
        pos.setXYZ(i, 0, 0, 0)
        screen[i * 3] = NaN
        screen[i * 3 + 2] = 0
        continue
      }
      pos.setXYZ(i, x, y, z)
      const dist = Math.hypot(x, y, z)
      _v.set(x, y, z).project(camera)
      const o = s.occluder
      const hidden =
        o >= 0 &&
        o !== i &&
        isOccluded(
          x,
          y,
          z,
          s.relative[o * 3],
          s.relative[o * 3 + 1],
          s.relative[o * 3 + 2],
          s.radii[o],
        )
      const inFront = !hidden && _v.z < 1 && Math.abs(_v.x) < 1.2 && Math.abs(_v.y) < 1.2
      screen[i * 3] = inFront ? size.left + ((_v.x + 1) / 2) * size.width : NaN
      screen[i * 3 + 1] = size.top + ((1 - _v.y) / 2) * size.height
      screen[i * 3 + 2] = (s.radii[i] * pxPerUnit) / Math.max(dist, 1e-12)
    }

    const picks: ScreenCandidate[] = []
    const labels: LabelCandidate[] = []
    let selectedPx = 0
    let hoveredPx = 0
    bodies.forEach((b, i) => {
      const sx = screen[i * 3]
      const sy = screen[i * 3 + 1]
      const radiusPx = screen[i * 3 + 2]
      const markerPx = MARKER_PX[b.kind]
      // Quả cầu đã thấy rõ → bỏ marker.
      let alpha = s.blend * (1 - smoothstep(3, 8, radiusPx))
      let parentGap = Infinity
      if (b.kind === 'moon') {
        const p = b.parentIndex
        parentGap = Math.hypot(sx - screen[p * 3], sy - screen[p * 3 + 1]) - screen[p * 3 + 2]
        alpha *= smoothstep(6, 18, parentGap)
      }
      sizes.setX(i, Number.isNaN(sx) || alpha <= 0.01 ? 0 : markerPx)
      alphas.setX(i, alpha)
      if (Number.isNaN(sx) || s.blend < 0.5) return
      // Đang ở sát mặt đất: tên và vùng bấm của chính thiên thể đó phủ cả màn hình, bỏ qua.
      if (i === s.occluder && radiusPx > size.height * 0.75) return
      const visible = alpha > 0.25 || radiusPx > 3
      if (!visible) return
      picks.push({
        id: b.id,
        x: sx,
        y: sy,
        depth: Math.hypot(s.relative[i * 3], s.relative[i * 3 + 1], s.relative[i * 3 + 2]),
        radius: Math.max(radiusPx, 10),
      })
      // Đĩa đã lớn (> ~50 px) thì bản thân hành tinh là dấu hiệu — không vẽ vòng quanh nó.
      const shown = radiusPx > 25 ? 0 : Math.max(markerPx * (alpha > 0.25 ? 1 : 0), radiusPx * 2)
      if (b.id === s.selectedId) selectedPx = shown
      if (b.id === s.hoveredId) hoveredPx = shown
      const emphasised = b.id === s.selectedId || b.id === s.hoveredId
      if (s.labels && (b.kind !== 'moon' || parentGap > 24 || emphasised)) {
        labels.push({
          id: b.id,
          x: sx - size.left + Math.max(markerPx / 2, radiusPx) + 6,
          y: sy - size.top,
          width: b.name.length * LABEL_CHAR_PX + 10,
          height: LABEL_HEIGHT_PX,
          priority:
            (b.id === s.selectedId ? 10 : emphasised ? 5 : 0) +
            (b.kind === 'sun' ? 3 : b.kind === 'planet' ? 2 : 1),
        })
      }
    })
    this.candidates = picks
    this.placeRing(n, s.selectedId, selectedPx, 16, s)
    this.placeRing(n + 1, s.hoveredId !== s.selectedId ? s.hoveredId : null, hoveredPx, 10, s)
    pos.needsUpdate = sizes.needsUpdate = alphas.needsUpdate = true
    placeLabels(systemLabels, labels, s.selectedId)
    this.material.uniforms.uPixelRatio.value = gl.getPixelRatio()
    this.material.uniforms.uTime.value += delta
  }

  /** Ẩn hết (khi cảnh hệ không hiện). */
  hide() {
    this.candidates = []
    const sizes = this.geometry.attributes.aSize as BufferAttribute
    ;(sizes.array as Float32Array).fill(0)
    sizes.needsUpdate = true
    placeLabels(systemLabels, [], null)
  }

  dispose() {
    this.geometry.dispose()
    this.material.dispose()
  }

  private placeRing(
    slot: number,
    id: string | null,
    shownPx: number,
    pad: number,
    s: SystemMarkerInput,
  ) {
    const sizes = this.geometry.attributes.aSize as BufferAttribute
    const i = id ? this.bodies.findIndex((b) => b.id === id) : -1
    if (i < 0 || shownPx === 0) {
      sizes.setX(slot, 0)
      return
    }
    ;(this.geometry.attributes.position as BufferAttribute).setXYZ(
      slot,
      s.relative[i * 3],
      s.relative[i * 3 + 1],
      s.relative[i * 3 + 2],
    )
    sizes.setX(slot, Math.max(shownPx + pad, 26))
    ;(this.geometry.attributes.aAlpha as BufferAttribute).setX(slot, s.blend)
  }
}
