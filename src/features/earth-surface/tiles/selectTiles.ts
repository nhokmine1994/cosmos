import { Sphere, Vector3, type Frustum } from 'three'
import { EARTH_KM, MAX_TILE_ZOOM, MIN_TILE_ZOOM } from '../config'
import { directionFromLatLon, mercatorLat, mercatorLon, tileKey, tileSizeKm } from './mercator'

/** Đỉnh núi cao nhất (km): dùng khi chưa biết địa hình của ô. */
const MAX_HEIGHT_KM = 9

/** Một nút của quadtree. `ready` = đã có lưới để vẽ. */
export interface TileNode {
  key: string
  z: number
  x: number
  y: number
  /** Hướng tâm ô (đơn vị). */
  dir: Vector3
  sizeKm: number
  /** Bán kính bao theo mặt đất (km). */
  reachKm: number
  minHeight: number
  maxHeight: number
  ready: boolean
  children: TileNode[] | null
}

export interface SelectInput {
  /** Vị trí camera (km, hệ gắn với Trái Đất). */
  camera: Vector3
  /** Khối nhìn trong hệ có gốc tại camera. */
  frustum: Frustum
  /** Pixel trên mỗi radian ở giữa màn hình. */
  pxPerRad: number
  /** Chia ô khi một texel ảnh lớn hơn mức này (px). */
  maxTexelPx: number
}

export interface Selection {
  /** Ô vẽ frame này (phủ kín, không chồng). */
  draw: TileNode[]
  /** Ô cần dựng lưới để thay ô cha thô hơn. */
  pending: TileNode[]
}

export function createNode(z: number, x: number, y: number, parent?: TileNode): TileNode {
  const n = 2 ** z
  const lat = mercatorLat((y + 0.5) / n)
  const sizeKm = tileSizeKm(z, y)
  // Ô lớn ở vĩ độ cao không vuông: lấy góc xa nhất.
  const dir = directionFromLatLon(lat, mercatorLon((x + 0.5) / n), new Vector3())
  const corner = new Vector3()
  let reach = 0
  for (const [i, j] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [0.5, 0],
    [0.5, 1],
  ]) {
    directionFromLatLon(mercatorLat((y + j) / n), mercatorLon((x + i) / n), corner)
    reach = Math.max(reach, dir.angleTo(corner))
  }
  return {
    key: tileKey(z, x, y),
    z,
    x,
    y,
    dir,
    sizeKm,
    reachKm: reach * EARTH_KM,
    minHeight: 0,
    maxHeight: parent?.maxHeight ?? MAX_HEIGHT_KM,
    ready: false,
    children: null,
  }
}

export function createRoots(): TileNode[] {
  const n = 2 ** MIN_TILE_ZOOM
  return Array.from({ length: n * n }, (_, i) =>
    createNode(MIN_TILE_ZOOM, i % n, Math.floor(i / n)),
  )
}

const _sphere = new Sphere()

/** Khoảng cách gần nhất từ camera tới ô (km), tính theo cung mặt đất và độ cao. */
export function tileDistance(node: TileNode, camera: Vector3): number {
  const r = camera.length()
  const dx = camera.x / r - node.dir.x
  const dy = camera.y / r - node.dir.y
  const dz = camera.z / r - node.dir.z
  const ground = Math.max(0, Math.hypot(dx, dy, dz) * EARTH_KM - node.reachKm)
  return Math.hypot(ground, Math.max(0.05, r - EARTH_KM - node.maxHeight))
}

/** Ô có thể nhìn thấy: không khuất sau đường chân trời và nằm trong khối nhìn. */
export function isTileVisible(node: TileNode, { camera, frustum }: SelectInput): boolean {
  const d = camera.length()
  const occluder = EARTH_KM - 1
  const horizon =
    Math.acos(Math.min(1, occluder / d)) +
    Math.acos(Math.min(1, occluder / (EARTH_KM + node.maxHeight)))
  const angle = Math.acos(Math.max(-1, Math.min(1, camera.dot(node.dir) / d)))
  if (angle - node.reachKm / EARTH_KM > horizon) return false
  const mid = (node.minHeight + node.maxHeight) / 2
  _sphere.center
    .copy(node.dir)
    .multiplyScalar(EARTH_KM + mid)
    .sub(camera)
  // Cộng thêm độ võng của ô lớn và nửa khoảng độ cao.
  _sphere.radius = node.reachKm + (node.maxHeight - node.minHeight) / 2 + 0.05
  return frustum.intersectsSphere(_sphere)
}

/**
 * Ô nhìn xiên bị ép dẹt trên màn hình (chiều dọc co theo độ cao / khoảng cách) nên không cần nét như
 * ô ngay dưới camera: nới ngưỡng chia tới 1,7 lần về phía chân trời.
 */
function obliqueness(distance: number, altitude: number): number {
  return Math.min(1.7, Math.max(1, (distance / altitude) ** 0.4))
}

/**
 * Duyệt quadtree: chia ô cho tới khi texel đủ nhỏ. Chỉ thay ô cha bằng 4 ô con khi các ô con nhìn
 * thấy đều đã có lưới — không bao giờ có lỗ thủng.
 */
export function selectTiles(roots: readonly TileNode[], input: SelectInput): Selection {
  const out: Selection = { draw: [], pending: [] }
  const altitude = Math.max(0.05, input.camera.length() - EARTH_KM)
  const visit = (node: TileNode) => {
    const distance = tileDistance(node, input.camera)
    const texelPx = ((node.sizeKm / 256) * input.pxPerRad) / distance
    if (node.z < MAX_TILE_ZOOM && texelPx > input.maxTexelPx * obliqueness(distance, altitude)) {
      node.children ??= [0, 1, 2, 3].map((i) =>
        createNode(node.z + 1, node.x * 2 + (i & 1), node.y * 2 + (i >> 1), node),
      )
      const visible = node.children.filter((c) => isTileVisible(c, input))
      const missing = visible.filter((c) => !c.ready)
      if (missing.length === 0) {
        for (const c of visible) visit(c)
        return
      }
      out.pending.push(...missing)
    }
    out.draw.push(node)
  }
  for (const r of roots) {
    if (!isTileVisible(r, input)) continue
    if (r.ready) visit(r)
    else out.pending.push(r)
  }
  return out
}
