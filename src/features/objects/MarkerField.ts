import type { RootState } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, Color, PerspectiveCamera, Vector3 } from 'three'
import type { LayerVisibility } from '@/types/app'
import type { CatalogObject } from '@/types/celestial'
import { KIND_LAYER } from './kindLayer'
import { labelDistance, layoutLabels, type LabelCandidate } from './labelLayout'
import { labelElements } from './labelRegistry'
import { markerAppearance, MARKER_SHAPE, pickRadiusPx } from './markerAppearance'
import { createMarkerMaterial } from './materials/createMarkerMaterial'
import { pickCandidate, type ScreenCandidate } from './picking'

/** Ước lượng bề rộng ký tự nhãn (px, cỡ chữ 12) để tránh chồng nhãn. */
const LABEL_CHAR_PX = 7
const LABEL_HEIGHT_PX = 18

const _v = new Vector3()

/** Trạng thái đọc từ store mỗi frame. */
export interface MarkerFrameInput {
  /** false = ẩn hết (chưa vào khám phá, hoặc đang ẩn giao diện). */
  active: boolean
  layers: LayerVisibility
  selectedId: string | null
  hoveredId: string | null
  /** Con trỏ chuột (toạ độ cửa sổ) để tính đối tượng dưới con trỏ. */
  pointer: { x: number; y: number } | null
}

/**
 * Dữ liệu GPU + logic mỗi frame của marker thiên thể (không phụ thuộc React):
 * kích thước/độ đậm theo khoảng cách, ẩn theo lớp, vòng chọn / rê chuột, ứng viên chọn trên
 * màn hình, đặt nhãn DOM. Hai đỉnh cuối của geometry là vòng chọn và vòng rê chuột.
 */
export class MarkerField {
  readonly geometry = new BufferGeometry()
  readonly material = createMarkerMaterial()
  /** Ứng viên chọn của frame gần nhất (toạ độ cửa sổ). */
  candidates: ScreenCandidate[] = []
  private readonly objects: readonly CatalogObject[]
  private readonly index: Map<string, number>

  constructor(objects: readonly CatalogObject[]) {
    this.objects = objects
    this.index = new Map(objects.map((o, i) => [o.id, i]))
    const n = objects.length
    const positions = new Float32Array((n + 2) * 3)
    const colors = new Float32Array((n + 2) * 3)
    const shapes = new Float32Array(n + 2)
    const c = new Color()
    objects.forEach((o, i) => {
      positions.set(o.position, i * 3)
      colors.set(c.set(o.color).toArray(), i * 3)
      shapes[i] = MARKER_SHAPE[o.kind]
    })
    shapes[n] = MARKER_SHAPE.selection
    shapes[n + 1] = MARKER_SHAPE.hover
    this.geometry.setAttribute('position', new BufferAttribute(positions, 3))
    this.geometry.setAttribute('aColor', new BufferAttribute(colors, 3))
    this.geometry.setAttribute('aShape', new BufferAttribute(shapes, 1))
    this.geometry.setAttribute('aSize', new BufferAttribute(new Float32Array(n + 2), 1))
    this.geometry.setAttribute('aAlpha', new BufferAttribute(new Float32Array(n + 2), 1))
  }

  pick(x: number, y: number): string | null {
    return pickCandidate(this.candidates, x, y)
  }

  /** Cập nhật một frame; trả về id đối tượng dưới con trỏ. */
  update({ camera, size, gl }: RootState, delta: number, s: MarkerFrameInput): string | null {
    const sizes = this.geometry.attributes.aSize as BufferAttribute
    const alphas = this.geometry.attributes.aAlpha as BufferAttribute
    const fov = camera instanceof PerspectiveCamera ? camera.fov : 60
    const pxPerUnit = size.height / (2 * Math.tan((fov * Math.PI) / 360))

    const picks: ScreenCandidate[] = []
    const labels: LabelCandidate[] = []
    let selectedSize = 0
    let hoveredSize = 0
    this.objects.forEach((o, i) => {
      const visible = s.active && s.layers[KIND_LAYER[o.kind]]
      _v.set(...o.position)
      const dist = _v.distanceTo(camera.position)
      const look = markerAppearance(o, dist, pxPerUnit, size.height)
      sizes.setX(i, visible ? look.sizePx : 0)
      alphas.setX(i, look.alpha)
      if (!visible) return
      _v.project(camera)
      if (_v.z > 1 || Math.abs(_v.x) > 1.2 || Math.abs(_v.y) > 1.2) return
      const x = size.left + ((_v.x + 1) / 2) * size.width
      const y = size.top + ((1 - _v.y) / 2) * size.height
      picks.push({ id: o.id, x, y, depth: dist, radius: pickRadiusPx(look.sizePx) })
      const selected = o.id === s.selectedId
      const hovered = o.id === s.hoveredId
      if (selected) selectedSize = look.sizePx
      if (hovered) hoveredSize = look.sizePx
      if (s.layers.labels && (selected || hovered || dist < labelDistance(o.prominence))) {
        labels.push({
          id: o.id,
          x: x - size.left + look.sizePx / 2 + 6,
          y: y - size.top,
          width: o.name.length * LABEL_CHAR_PX + 10,
          height: LABEL_HEIGHT_PX,
          priority: (selected ? 10 : hovered ? 5 : 0) + o.prominence,
        })
      }
    })
    this.candidates = picks

    const n = this.objects.length
    this.placeRing(n, s.selectedId, selectedSize, 16)
    this.placeRing(n + 1, s.hoveredId !== s.selectedId ? s.hoveredId : null, hoveredSize, 10)
    sizes.needsUpdate = alphas.needsUpdate = true
    this.geometry.attributes.position.needsUpdate = true

    this.placeLabels(labels, s.selectedId)
    this.material.uniforms.uPixelRatio.value = gl.getPixelRatio()
    this.material.uniforms.uTime.value += delta
    return s.active && s.pointer ? pickCandidate(picks, s.pointer.x, s.pointer.y) : null
  }

  dispose() {
    this.geometry.dispose()
    this.material.dispose()
  }

  /** Vòng bám theo đối tượng (chỉ khi đối tượng đang hiện trên màn hình). */
  private placeRing(slot: number, id: string | null, markerSize: number, pad: number) {
    const sizes = this.geometry.attributes.aSize as BufferAttribute
    const i = id ? this.index.get(id) : undefined
    if (i === undefined || markerSize === 0) {
      sizes.setX(slot, 0)
      return
    }
    ;(this.geometry.attributes.position as BufferAttribute).setXYZ(
      slot,
      ...this.objects[i].position,
    )
    sizes.setX(slot, Math.max(markerSize + pad, 26))
    ;(this.geometry.attributes.aAlpha as BufferAttribute).setX(slot, 1)
  }

  /** Nhãn DOM: ghi trực tiếp style, không qua React. */
  private placeLabels(labels: LabelCandidate[], selectedId: string | null) {
    const shown = layoutLabels(labels)
    const byId = new Map(labels.map((l) => [l.id, l]))
    for (const [id, el] of labelElements()) {
      const l = shown.has(id) ? byId.get(id) : undefined
      if (l) {
        el.style.transform = `translate3d(${l.x.toFixed(1)}px, ${(l.y - l.height / 2).toFixed(1)}px, 0)`
        el.dataset.visible = 'true'
        el.dataset.selected = String(id === selectedId)
      } else el.dataset.visible = 'false'
    }
  }
}
