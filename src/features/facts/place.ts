import type { CameraView } from '@/engine/camera'
import { getExoSystem } from '@/features/exoplanets/model'
import { SUN_POSITION } from '@/features/objects/coordinates'
import { BODIES, BODY_INDEX } from '@/features/solar-system/model/solarSystem'

/** Thiên thể trong Hệ Mặt Trời có bộ chủ đề riêng. */
export const BODY_PLACES = [
  'sun',
  'mercury',
  'venus',
  'earth',
  'moon',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
] as const
export type BodyPlace = (typeof BODY_PLACES)[number]

/** Nơi người dùng đang xem, quyết định biểu tượng và danh sách kiến thức nhanh. */
export type Place =
  | { kind: 'galaxy' }
  | { kind: 'galactic-center' }
  | { kind: 'deep-sky' }
  | { kind: 'solar-system' }
  | { kind: 'body'; body: BodyPlace }
  | { kind: 'earth-ground' }
  /** `system` = khoá của hệ trong exoplanets.json. */
  | { kind: 'exoplanets'; system: string; host: string }
  | { kind: 'studio' }

/** Camera cách tâm thiên hà dưới 4.000 năm ánh sáng (40 đv cảnh) là đang ở lõi. */
const CORE_UNITS = 40
/** Nhìn một điểm từ dưới 800 năm ánh sáng: đang xem từng sao, tinh vân. */
const CLOSE_UP_UNITS = 8
/** Điểm nhìn cách Mặt Trời dưới khoảng này (đv cảnh) thì coi là nhìn Hệ Mặt Trời. */
const NEAR_SUN_UNITS = 0.02
/** Xa hơn bấy nhiêu lần khoảng cách Focus thì thiên thể chỉ còn là một chấm: đang xem cả hệ. */
const SUN_FOCUS_RANGE = 4
const BODY_FOCUS_RANGE = 12

type Vec3 = readonly number[]
const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const isBodyPlace = (id: string): id is BodyPlace => (BODY_PLACES as readonly string[]).includes(id)

function systemPlace(
  view: Extract<CameraView, { scale: 'system' }>,
  focusDistance: (id: string) => number,
): Place {
  const host = view.host ?? 'sun'
  if (host !== 'sun') {
    const system = getExoSystem(host)
    return system ? { kind: 'exoplanets', system: system.key, host } : { kind: 'studio' }
  }
  if (view.surface) return { kind: 'earth-ground' }
  const index = BODY_INDEX.get(view.anchor)
  // Hành tinh tự tạo quanh Mặt Trời.
  if (index === undefined) return { kind: 'studio' }
  const reach =
    focusDistance(view.anchor) * (view.anchor === 'sun' ? SUN_FOCUS_RANGE : BODY_FOCUS_RANGE)
  if (Math.hypot(...view.position) > reach) return { kind: 'solar-system' }
  const { id, parentIndex } = BODIES[index]
  const body = isBodyPlace(id) ? id : BODIES[parentIndex]?.id
  return body && isBodyPlace(body) ? { kind: 'body', body } : { kind: 'solar-system' }
}

/**
 * Góc nhìn → nơi đang xem. Đang bay thì góc nhìn là điểm đến, nên danh sách đổi ngay khi lên đường.
 * `focusDistance`: khoảng cách Focus (AU) của thiên thể ở thang kích thước đang dùng.
 */
export function placeOf(view: CameraView, focusDistance: (id: string) => number): Place {
  if (view.scale === 'system') return systemPlace(view, focusDistance)
  if (Math.hypot(...view.position) < CORE_UNITS) return { kind: 'galactic-center' }
  // Bay tự do: điểm nhìn chỉ là hướng trước mặt, không phải vật đang xem.
  const focus = view.mode === 'free' ? SUN_POSITION : view.target
  if (dist(view.position, focus) < CLOSE_UP_UNITS) {
    return { kind: dist(focus, SUN_POSITION) < NEAR_SUN_UNITS ? 'solar-system' : 'deep-sky' }
  }
  return { kind: 'galaxy' }
}

/** Hai nơi khác nhau ⇔ khoá khác nhau. */
export function placeKey(place: Place): string {
  if (place.kind === 'body') return place.body
  if (place.kind === 'exoplanets') return place.system
  return place.kind
}
