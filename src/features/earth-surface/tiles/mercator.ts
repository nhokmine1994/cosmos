import { Vector3 } from 'three'
import { EARTH_KM } from '../config'

const DEG = Math.PI / 180
/** Vĩ độ giới hạn của Web Mercator (độ). */
export const MAX_MERCATOR_LAT = 85.0511287798066

export interface TileId {
  z: number
  x: number
  y: number
}

export const tileKey = (z: number, x: number, y: number) => `${z}/${x}/${y}`

/** Kinh độ (rad) tại toạ độ Mercator chuẩn hoá u ∈ [0, 1]. */
export const mercatorLon = (u: number) => (u * 2 - 1) * Math.PI
/** Vĩ độ (rad) tại toạ độ Mercator chuẩn hoá v ∈ [0, 1] (0 = cực Bắc). */
export const mercatorLat = (v: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * v)))

/** (vĩ độ, kinh độ) theo độ → Mercator chuẩn hoá [u, v]. */
export function lonLatToMercator(latDeg: number, lonDeg: number): [number, number] {
  const lat = Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, latDeg)) * DEG
  const u = lonDeg / 360 + 0.5
  return [u - Math.floor(u), (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2]
}

/** Ô chứa một điểm ở mức z. */
export function tileAt(latDeg: number, lonDeg: number, z: number): TileId {
  const [u, v] = lonLatToMercator(latDeg, lonDeg)
  const n = 2 ** z
  return { z, x: Math.min(n - 1, Math.floor(u * n)), y: Math.min(n - 1, Math.floor(v * n)) }
}

/**
 * Hướng đơn vị trong hệ toạ độ gắn với Trái Đất: +Y = cực Bắc, +X = kinh tuyến gốc — trùng cách
 * `SphereGeometry` của three trải texture equirect, nên khớp texture nền.
 */
export function directionFromLatLon(lat: number, lon: number, out: Vector3): Vector3 {
  const c = Math.cos(lat)
  return out.set(c * Math.cos(lon), Math.sin(lat), -c * Math.sin(lon))
}

/** Ngược lại: hướng → [vĩ độ, kinh độ] (rad). */
export function latLonFromDirection(d: Vector3): [number, number] {
  const r = d.length()
  return [Math.asin(Math.max(-1, Math.min(1, d.y / r))), Math.atan2(-d.z, d.x)]
}

/** Cạnh ô theo kinh tuyến/vĩ tuyến tại tâm ô (km). Mercator bảo toàn góc nên ô gần vuông. */
export function tileSizeKm(z: number, y: number): number {
  const lat = mercatorLat((y + 0.5) / 2 ** z)
  return (Math.cos(lat) * 2 * Math.PI * EARTH_KM) / 2 ** z
}

/** Phần của ô tổ tiên `az` mà ô (z, x, y) chiếm: [tỉ lệ, lệch u, lệch v]. */
export function subTile(z: number, x: number, y: number, az: number): [number, number, number] {
  const k = 2 ** (z - az)
  return [1 / k, (x % k) / k, (y % k) / k]
}
