import type { RootState } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, Color, PerspectiveCamera, Vector3 } from 'three'
import type { LayerId, LayerVisibility } from '@/types/app'
import type { CatalogObject } from '@/types/celestial'
import type { ElementRegistry } from '@/utils/elementRegistry'
import { KIND_LAYER } from './kindLayer'
import type { LabelCandidate } from '@/utils/screen/labelLayout'
import { placeLabels } from '@/utils/screen/placeLabels'
import { labelDistance } from './labelDistance'
import { catalogLabels } from './labelRegistry'
import { isBehindNearBody } from '@/engine/camera'
import { createMarkerMaterial, MARKER_SHAPE } from '@/engine/rendering/markers'
import { markerAppearance, pickRadiusPx } from './markerAppearance'
import type { ScreenCandidate } from '@/utils/screen/picking'

/** Ước lượng bề rộng ký tự nhãn (px, cỡ chữ 12) để tránh chồng nhãn. */
const LABEL_CHAR_PX = 7
const LABEL_HEIGHT_PX = 18

const _v = new Vector3()
const _d = new Vector3()

/** Đủ thông tin để vẽ marker (thiên thể danh mục, sao tự tạo). */
export type MarkerObject = Pick<
  CatalogObject,
  'id' | 'name' | 'kind' | 'position' | 'color' | 'prominence' | 'sizeLy'
>

/** Trạng thái đọc từ store mỗi frame. */
export interface MarkerFrameInput {
  /** false = ẩn hết (chưa vào khám phá, hoặc đang ẩn giao diện). */
  active: boolean
  /** Đối tượng không vẽ marker (vd. sao chủ của hệ đang vào — cảnh hệ vẽ thay). */
  hiddenId: string | null
  layers: LayerVisibility
  selectedId: string | null
  hoveredId: string | null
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
  private readonly objects: readonly MarkerObject[]
  private readonly index: Map<string, number>
  private readonly labels: ElementRegistry

  /** Lớp chung cho mọi đối tượng (mặc định: theo loại, xem KIND_LAYER). */
  private readonly layer: LayerId | null

  constructor(
    objects: readonly MarkerObject[],
    labels: ElementRegistry = catalogLabels,
    layer: LayerId | null = null,
  ) {
    this.objects = objects
    this.labels = labels
    this.layer = layer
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

  /** Cập nhật một frame: kích thước, vòng, ứng viên chọn, nhãn. */
  update({ camera, size, gl }: RootState, delta: number, s: MarkerFrameInput) {
    const sizes = this.geometry.attributes.aSize as BufferAttribute
    const alphas = this.geometry.attributes.aAlpha as BufferAttribute
    const fov = camera instanceof PerspectiveCamera ? camera.fov : 60
    const pxPerUnit = size.height / (2 * Math.tan((fov * Math.PI) / 360))

    const picks: ScreenCandidate[] = []
    const labels: LabelCandidate[] = []
    let selectedSize = 0
    let hoveredSize = 0
    this.objects.forEach((o, i) => {
      _v.set(...o.position)
      const dist = _v.distanceTo(camera.position)
      _d.subVectors(_v, camera.position).divideScalar(dist || 1)
      const visible =
        s.active &&
        s.layers[this.layer ?? KIND_LAYER[o.kind]] &&
        o.id !== s.hiddenId &&
        !isBehindNearBody(_d)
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

    placeLabels(this.labels, labels, s.selectedId)
    this.material.uniforms.uPixelRatio.value = gl.getPixelRatio()
    this.material.uniforms.uTime.value += delta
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
}
