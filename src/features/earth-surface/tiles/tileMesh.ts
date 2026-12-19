import { Vector3 } from 'three'
import { EARTH_KM } from '../config'
import {
  directionFromLatLon,
  MAX_MERCATOR_LAT,
  mercatorLat,
  mercatorLon,
  tileSizeKm,
} from './mercator'

/** Số đoạn mỗi cạnh ô. */
export const SEGMENTS = 32
const ROW = SEGMENTS + 1
const GRID = ROW * ROW
const RIM = SEGMENTS * 4
export const TILE_VERTICES = GRID + RIM

/** Đỉnh viền theo chiều kim đồng hồ, bắt đầu từ góc Tây Bắc. */
const rim: number[] = []
for (let i = 0; i < SEGMENTS; i++) rim.push(i)
for (let j = 0; j < SEGMENTS; j++) rim.push(j * ROW + SEGMENTS)
for (let i = SEGMENTS; i > 0; i--) rim.push(SEGMENTS * ROW + i)
for (let j = SEGMENTS; j > 0; j--) rim.push(j * ROW)

/** Chỉ số tam giác chung cho mọi ô (mặt trên + váy che khe giữa các mức chi tiết). */
export function tileIndices(): Uint16Array {
  const out = new Uint16Array(SEGMENTS * SEGMENTS * 6 + RIM * 6)
  let k = 0
  for (let j = 0; j < SEGMENTS; j++) {
    for (let i = 0; i < SEGMENTS; i++) {
      const a = j * ROW + i
      const b = a + ROW
      out.set([a, b, a + 1, b, b + 1, a + 1], k)
      k += 6
    }
  }
  for (let r = 0; r < RIM; r++) {
    const next = (r + 1) % RIM
    out.set([rim[r], rim[next], GRID + r, rim[next], GRID + next, GRID + r], k)
    k += 6
  }
  return out
}

/** UV trong ô (v = 0 ở cạnh Bắc, khớp hàng đầu của ảnh) — chung cho mọi ô. */
export function tileUvs(): Float32Array {
  const out = new Float32Array(TILE_VERTICES * 2)
  for (let j = 0; j < ROW; j++) {
    for (let i = 0; i < ROW; i++) out.set([i / SEGMENTS, j / SEGMENTS], (j * ROW + i) * 2)
  }
  rim.forEach((v, r) => out.set([out[v * 2], out[v * 2 + 1]], (GRID + r) * 2))
  return out
}

/** Độ cao (km) tại vị trí tương đối trong ô (0–1, có thể nhỉnh ra ngoài để tính độ dốc). */
export type HeightSampler = (u: number, v: number) => number

export interface TileMeshData {
  /** Gốc toạ độ của ô (km, hệ gắn với Trái Đất); đỉnh lưu tương đối với nó để giữ độ chính xác. */
  origin: Vector3
  positions: Float32Array
  normals: Float32Array
  /** UV trên texture nền equirect (v = 1 ở cực Bắc). */
  baseUvs: Float32Array
  minHeight: number
  maxHeight: number
}

const _up = new Vector3()

/**
 * Lưới một ô: mặt cầu + độ cao, pháp tuyến theo độ dốc địa hình, và váy thả xuống quanh viền.
 * Sát vĩ độ giới hạn, địa hình hạ dần về 0 để nối với chỏm cực phẳng.
 */
export function buildTileMesh(
  z: number,
  x: number,
  y: number,
  height: HeightSampler,
): TileMeshData {
  const n = 2 ** z
  const size = tileSizeKm(z, y)
  const step = 1 / SEGMENTS
  const positions = new Float32Array(TILE_VERTICES * 3)
  const normals = new Float32Array(TILE_VERTICES * 3)
  const baseUvs = new Float32Array(TILE_VERTICES * 2)
  const origin = directionFromLatLon(
    mercatorLat((y + 0.5) / n),
    mercatorLon((x + 0.5) / n),
    new Vector3(),
  ).multiplyScalar(EARTH_KM)

  // Độ cao cả vành ngoài một đoạn lưới: độ dốc ở mép ô khớp với ô bên cạnh.
  const W = ROW + 2
  const h = new Float32Array(W * W)
  const polar = new Float32Array(W)
  for (let j = 0; j < W; j++) {
    const lat = Math.abs(mercatorLat((y + (j - 1) * step) / n)) * (180 / Math.PI)
    polar[j] = Math.max(0, Math.min(1, (MAX_MERCATOR_LAT - lat) / 2))
    for (let i = 0; i < W; i++) h[j * W + i] = height((i - 1) * step, (j - 1) * step) * polar[j]
  }

  let min = Infinity
  let max = -Infinity
  for (let j = 0; j < ROW; j++) {
    const v = (y + j * step) / n
    const lat = mercatorLat(v)
    const sinLat = Math.sin(lat)
    const cosLat = Math.cos(lat)
    // Khoảng cách giữa hai mẫu kề (km) theo cả hai chiều.
    const run = (2 * step * cosLat * 2 * Math.PI * EARTH_KM) / n
    for (let i = 0; i < ROW; i++) {
      const lon = mercatorLon((x + i * step) / n)
      const cosLon = Math.cos(lon)
      const sinLon = Math.sin(lon)
      const k = j * ROW + i
      const c = (j + 1) * W + i + 1
      const e = h[c]
      min = Math.min(min, e)
      max = Math.max(max, e)
      directionFromLatLon(lat, lon, _up)
      const r = EARTH_KM + e
      positions[k * 3] = _up.x * r - origin.x
      positions[k * 3 + 1] = _up.y * r - origin.y
      positions[k * 3 + 2] = _up.z * r - origin.z
      const east = (h[c + 1] - h[c - 1]) / run
      const north = (h[c - W] - h[c + W]) / run
      // Pháp tuyến = lên − dốc Đông · Đông − dốc Bắc · Bắc.
      const nx = _up.x + east * sinLon + north * cosLon * sinLat
      const ny = _up.y - north * cosLat
      const nz = _up.z + east * cosLon - north * sinLon * sinLat
      const len = Math.hypot(nx, ny, nz)
      normals[k * 3] = nx / len
      normals[k * 3 + 1] = ny / len
      normals[k * 3 + 2] = nz / len
      baseUvs[k * 2] = (x + i * step) / n
      baseUvs[k * 2 + 1] = 0.5 + lat / Math.PI
    }
  }

  // Váy: sâu hơn sai lệch lớn nhất giữa hai mức (độ võng mặt cầu + địa hình).
  const drop = size * 0.03 + Math.min(size * 0.1, (max - min) * 0.5) + 0.02
  rim.forEach((src, r) => {
    const k = GRID + r
    _up
      .set(
        positions[src * 3] + origin.x,
        positions[src * 3 + 1] + origin.y,
        positions[src * 3 + 2] + origin.z,
      )
      .normalize()
    positions[k * 3] = positions[src * 3] - _up.x * drop
    positions[k * 3 + 1] = positions[src * 3 + 1] - _up.y * drop
    positions[k * 3 + 2] = positions[src * 3 + 2] - _up.z * drop
    for (let a = 0; a < 3; a++) normals[k * 3 + a] = normals[src * 3 + a]
    baseUvs[k * 2] = baseUvs[src * 2]
    baseUvs[k * 2 + 1] = baseUvs[src * 2 + 1]
  })
  return { origin, positions, normals, baseUvs, minHeight: min, maxHeight: max }
}
