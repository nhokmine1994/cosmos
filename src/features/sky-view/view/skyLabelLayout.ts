import { Vector3, type PerspectiveCamera, type Quaternion } from 'three'
import { equatorialToScene, raDecToScene } from '@/features/solar-system/ephemeris/frames'
import { getLang } from '@/i18n'
import type { LabelCandidate } from '@/utils/screen/labelLayout'
import { placeLabels } from '@/utils/screen/placeLabels'
import { localDirection } from '../astro/horizon'
import type { SkyState } from '../astro/sky'
import { directionId, NAMED_STARS, skyLabelItems, skyLabels } from './labels'

/** Hành tinh mờ hơn mức này vẫn vẽ như mức này, để trời tối là tìm được cả bảy. */
export const FAINTEST_PLANET = 4
const LABEL_CHAR_PX = 7
const LABEL_HEIGHT_PX = 18

export interface SkyLabelInput {
  state: SkyState
  /** Hệ tại chỗ → trục cảnh. */
  frame: Quaternion
  camera: PerspectiveCamera
  size: { width: number; height: number }
  /** Cấp sao mờ nhất đang thấy. */
  limit: number
  sunPx: number
  moonPx: number
  stars: boolean
  labels: boolean
  directions: boolean
}

const STARS = NAMED_STARS.map((s) => ({
  id: s.id,
  mag: s.mag,
  direction: new Vector3(...raDecToScene(s.ra, s.dec)),
}))

const _p = new Vector3()
const _d = new Vector3()
const _up = new Vector3()

let widths = new Map<string, number>()
let widthsFor = ''

/** Bề rộng ước lượng theo số chữ; tính lại khi đổi ngôn ngữ. */
function labelWidth(id: string): number {
  if (widthsFor !== getLang()) {
    widthsFor = getLang()
    widths = new Map(skyLabelItems().map((l) => [l.id, l.name.length * LABEL_CHAR_PX + 10]))
  }
  return widths.get(id) ?? 60
}

/** Chiếu thiên thể, sao có tên và tám hướng lên màn hình rồi đặt nhãn. Gọi sau khi vẽ. */
export function writeSkyLabels(input: SkyLabelInput) {
  const { state: s, camera, size, limit } = input
  const out: LabelCandidate[] = []
  const push = (
    id: string,
    direction: Vector3,
    priority: number,
    gap: number,
    side: 'right' | 'below' = 'right',
  ) => {
    // Vật ở vô cực: chỉ xoay theo camera, không tịnh tiến.
    _p.copy(direction).transformDirection(camera.matrixWorldInverse)
    if (_p.z > -0.02) return
    _p.applyMatrix4(camera.projectionMatrix)
    if (Math.abs(_p.x) > 1.05 || Math.abs(_p.y) > 1.05) return
    const width = labelWidth(id)
    const x = ((_p.x + 1) / 2) * size.width
    const y = ((1 - _p.y) / 2) * size.height
    out.push({
      id,
      x: side === 'right' ? x + gap : x - width / 2,
      y: side === 'right' ? y : y + gap,
      width,
      height: LABEL_HEIGHT_PX,
      priority,
    })
  }
  const local = (alt: number, az: number) =>
    _d.set(...localDirection({ alt, az })).applyQuaternion(input.frame)

  if (input.directions) {
    for (let i = 0; i < 8; i++) push(directionId(i), local(0, i * 45), i % 2 ? 8 : 10, 16, 'below')
  }
  if (input.labels) {
    if (s.sun.alt > 0) push('sky-sun', local(s.sun.alt, s.sun.az), 9, input.sunPx + 8)
    if (s.moon.alt > 0 && s.moon.fraction > 0.02)
      push('sky-moon', local(s.moon.alt, s.moon.az), 9, input.moonPx + 8)
    for (const p of s.planets) {
      if (p.alt > 1 && Math.min(p.magnitude, FAINTEST_PLANET) < limit)
        push(`sky-${p.id}`, _d.set(...equatorialToScene(p.direction)), 7 - p.magnitude / 10, 9)
    }
    if (input.stars) {
      _up.set(0, 1, 0).applyQuaternion(input.frame)
      for (const star of STARS) {
        if (star.mag < limit - 1 && star.direction.dot(_up) > 0.05)
          push(star.id, star.direction, 2 - star.mag / 10, 8)
      }
    }
  }
  placeLabels(skyLabels, out, null)
}

export function hideSkyLabels() {
  placeLabels(skyLabels, [], null)
}
