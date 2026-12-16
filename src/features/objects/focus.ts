import type { CameraPose } from '@/engine/camera'
import type { CatalogObject } from '@/types/celestial'
import { LY_PER_UNIT } from './coordinates'

type Vec3 = [number, number, number]

/** Khoảng cách nhìn (đv cảnh) khi Focus: tinh vân vừa khung hình, sao gần, lỗ đen trung tâm xa hơn. */
export function focusDistance(o: Pick<CatalogObject, 'kind' | 'sizeLy'>): number {
  if (o.kind === 'nebula') return Math.max(0.3, (1.5 * o.sizeLy) / LY_PER_UNIT)
  if (o.kind === 'black-hole') return 1.5
  return 0.3
}

/** Hướng mặc định khi camera đã ở ngay đối tượng: chếch lên trên mặt phẳng đĩa. */
const DEFAULT_DIR: Vec3 = [0, 0.45, 0.89]

/**
 * Tư thế Focus: nhìn vào đối tượng từ phía camera hiện tại (giữ hướng tiếp cận → không quay
 * vòng), ở khoảng cách `focusDistance`.
 */
export function focusPose(
  o: Pick<CatalogObject, 'position' | 'kind' | 'sizeLy'>,
  cameraPosition: Vec3,
): CameraPose {
  const [px, py, pz] = o.position
  let dx = cameraPosition[0] - px
  let dy = cameraPosition[1] - py
  let dz = cameraPosition[2] - pz
  let len = Math.hypot(dx, dy, dz)
  if (len < 1e-6) {
    ;[dx, dy, dz] = DEFAULT_DIR
    len = 1
  }
  const d = focusDistance(o)
  return {
    position: [px + (dx / len) * d, py + (dy / len) * d, pz + (dz / len) * d],
    target: [px, py, pz],
  }
}

/** Thời gian bay (giây) theo tỉ lệ khoảng cách đầu/cuối: bay xa lâu hơn, nhưng có trần. */
export function focusFlightSeconds(fromDistance: number, toDistance: number): number {
  const ratio = Math.max(1, fromDistance / Math.max(toDistance, 1e-6))
  return Math.min(4, Math.max(1.2, 1.2 + 0.55 * Math.log10(ratio)))
}
