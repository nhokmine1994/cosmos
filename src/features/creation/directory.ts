import type { Vector3 } from 'three'
import type { SystemDirectory } from '@/engine/camera'
import { EXO_SYSTEMS, exoHostOf, getExoSystem } from '@/features/exoplanets/model'
import { SUN_POSITION } from '@/features/objects/coordinates'
import { BODY_INDEX } from '@/features/solar-system/model/solarSystem'
import { displayedCreations } from '@/stores/useCreationStore'
import { isStar } from './model/factory'

/** Mã vệ tinh sinh tự động: `<id hành tinh>-m<k>`. */
const MOON_SUFFIX = /-m\d+$/

/** Sao chủ của một thiên thể (gốc, hệ hành tinh có thật hoặc tự tạo, kể cả bản xem trước); null = không thuộc hệ nào. */
export function hostOfBody(id: string): string | null {
  if (BODY_INDEX.has(id)) return 'sun'
  const exoHost = exoHostOf(id)
  if (exoHost) return exoHost
  const objects = displayedCreations()
  const find = (x: string) => objects.find((o) => o.id === x)
  const o = find(id) ?? (MOON_SUFFIX.test(id) ? find(id.replace(MOON_SUFFIX, '')) : undefined)
  if (!o) return null
  return isStar(o) ? o.id : o.hostId
}

/** Danh bạ hệ sao cho camera: Mặt Trời, các hệ hành tinh có thật và mọi sao tự tạo. */
export const systemDirectory: SystemDirectory = {
  hostPosition: (host, out: Vector3) => {
    if (host === 'sun') {
      out.set(...SUN_POSITION)
      return true
    }
    const exo = getExoSystem(host)
    if (exo) {
      out.set(...exo.position)
      return true
    }
    const star = displayedCreations().find((o) => o.id === host)
    if (!star || !isStar(star)) return false
    out.set(...star.position)
    return true
  },
  nearestHost: (p, radius) => {
    let best: string | null = null
    let bestD = radius
    const check = (id: string, q: readonly number[]) => {
      const d = Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2])
      if (d < bestD) {
        bestD = d
        best = id
      }
    }
    check('sun', SUN_POSITION)
    for (const s of EXO_SYSTEMS) check(s.id, s.position)
    for (const o of displayedCreations()) if (isStar(o)) check(o.id, o.position)
    return best
  },
  hostOf: hostOfBody,
}
