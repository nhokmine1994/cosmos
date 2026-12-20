import {
  BufferAttribute,
  BufferGeometry,
  ClampToEdgeWrapping,
  Frustum,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector3,
  Vector4,
  type Quaternion,
  type ShaderMaterial,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three'
import { createAtmosphereMaterial } from '@/features/solar-system/view/atmosphere'
import { DETAIL_ENTER, DETAIL_EXIT, EARTH_KM, ELEVATION, IMAGERY, MIN_TILE_ZOOM } from '../config'
import { createElevationDecoder } from '../tiles/elevationDecoder'
import { latLonFromDirection, lonLatToMercator, subTile, tileKey } from '../tiles/mercator'
import { createRoots, selectTiles, tileDistance, type TileNode } from '../tiles/selectTiles'
import { sampleHeight } from '../tiles/terrarium'
import { buildTileMesh, tileIndices, tileUvs } from '../tiles/tileMesh'
import { MissingTileError, TileQueue } from '../tiles/TileQueue'
import { createPolarCap } from './polarCap'
import { createSkyMaterial } from './skyMaterial'
import { createSharedUniforms, createSurfaceMaterial } from './surfaceMaterial'

/** Thời gian dành để dựng lưới ô mỗi frame (ms): zoom nhanh không làm khựng. */
const BUILD_BUDGET_MS = 3
const IMAGE_FADE_MS = 350
const MAX_MESHES = 420
/** Lớp vỏ sáng viền của khí quyển (giống cảnh hệ). */
const RIM_SCALE = 1.035
const DEG = 180 / Math.PI

interface TileMesh {
  node: TileNode
  mesh: Mesh<BufferGeometry, ShaderMaterial>
  origin: Vector3
  /** Mức DEM đã dùng để dựng (−1 = phẳng). */
  demZoom: number
  /** Khoá ảnh đang hiện (lớp B) và lớp đang mờ đi (A). */
  imageKey: string | null
  previousKey: string | null
  /** null = ô chưa từng hiện. */
  fadeStart: number | null
  lastUsed: number
}

export interface EarthSurfaceInput {
  /** Camera trong hệ gắn với Trái Đất: vị trí theo km từ tâm, hướng nhìn, góc nhìn dọc (độ). */
  position: Vector3
  quaternion: Quaternion
  fov: number
  aspect: number
  heightPx: number
  /** Hướng Mặt Trời trong hệ gắn với Trái Đất. */
  sun: Vector3
  cloudOffset: number
  /** Texture nền đang dùng của quả cầu (ngày, đêm, mây). */
  base: { day: Texture; night: Texture; clouds: Texture }
  atmosphere: boolean
  /** Ngưỡng chia ô (px mỗi texel ảnh): lớn hơn = ít ô hơn. */
  maxTexelPx: number
  /** 0 → 1: thay ánh sáng thật bằng ánh trưa tại chỗ (khi tua thời gian nhanh). */
  steadyLight: number
}

export interface SurfaceStats {
  drawn: number
  imagery: number
  elevation: number
  inFlight: number
  offline: boolean
  /** Đang hiện ít nhất một ảnh vệ tinh (phải ghi nguồn). */
  showsImagery: boolean
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const _m = new Matrix4()
const _up = new Vector3()
const _noon = new Vector3()

async function fetchTile(url: string, signal: AbortSignal): Promise<Blob> {
  const res = await fetch(url, { signal, credentials: 'omit' })
  if (res.status === 404 || res.status === 403) throw new MissingTileError(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.blob()
}

const parseKey = (key: string) => key.split('/').map(Number) as [number, number, number]
/** Khoá của ô tổ tiên ở mức `z` (z ≤ node.z). */
const ancestorKey = (node: TileNode, z: number) =>
  tileKey(z, node.x >> (node.z - z), node.y >> (node.z - z))
const demZoomFor = (node: TileNode) =>
  Math.max(0, Math.min(ELEVATION.maxZoom, node.z - ELEVATION.zoomOffset))

/**
 * Bề mặt Trái Đất nhiều mức chi tiết: quadtree ô Web Mercator, ảnh vệ tinh + địa hình tải theo phần
 * đang nhìn, trên nền texture 2K có sẵn (thiếu mạng thì chỉ còn nền). Cảnh riêng theo km, gắn với
 * Trái Đất, camera ở gốc; near/far theo độ cao nên đủ chính xác depth tới sát mặt đất.
 */
export class EarthSurfaceView {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(60, 1, 1, 1e5)
  active = false
  private readonly gl: WebGLRenderer
  private readonly images: TileQueue<Texture>
  private readonly dem: TileQueue<Float32Array>
  private readonly decoder = createElevationDecoder()
  private readonly roots = createRoots()
  private readonly tiles = new Map<string, TileMesh>()
  private readonly placeholder = new Texture()
  private readonly shared = createSharedUniforms(this.placeholder)
  private readonly index = new BufferAttribute(tileIndices(), 1)
  private readonly uv = new BufferAttribute(tileUvs(), 2)
  private readonly caps: Mesh<BufferGeometry, ShaderMaterial>[]
  private readonly sphere = new SphereGeometry(1, 64, 32)
  private readonly sky = new Mesh(this.sphere, createSkyMaterial())
  private readonly rim = new Mesh(this.sphere, createAtmosphereMaterial())
  private readonly frustum = new Frustum()
  private readonly wantImages = new Map<string, number>()
  private readonly wantDem = new Map<string, number>()
  private drawn: readonly TileNode[] = []
  private imagesShown = 0
  /** 1 = camera ở sát / trong khí quyển, 0 = ngoài không gian. */
  private inside = 0

  constructor(gl: WebGLRenderer, lowMemory = false) {
    this.gl = gl
    const anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy())
    this.images = new TileQueue<Texture>({
      maxConcurrent: 6,
      maxEntries: lowMemory ? 160 : 320,
      load: async (key, signal) => {
        const blob = await fetchTile(IMAGERY.url(...parseKey(key)), signal)
        const bitmap = await createImageBitmap(blob, {
          colorSpaceConversion: 'none',
          premultiplyAlpha: 'none',
        })
        const t = new Texture(bitmap as unknown as HTMLImageElement)
        t.flipY = false
        t.colorSpace = SRGBColorSpace
        t.wrapS = t.wrapT = ClampToEdgeWrapping
        t.magFilter = LinearFilter
        t.minFilter = LinearMipmapLinearFilter
        t.anisotropy = anisotropy
        t.needsUpdate = true
        return t
      },
      activate: (t) => gl.initTexture(t),
      release: (t) => {
        ;(t.image as unknown as ImageBitmap).close()
        t.dispose()
      },
    })
    this.dem = new TileQueue<Float32Array>({
      maxConcurrent: 6,
      maxEntries: lowMemory ? 48 : 96,
      load: async (key, signal) =>
        this.decoder.decode(await fetchTile(ELEVATION.url(...parseKey(key)), signal)),
    })
    this.caps = ([1, -1] as const).map((sign) => {
      const mesh = new Mesh(
        createPolarCap(sign),
        createSurfaceMaterial(this.shared, this.placeholder),
      )
      mesh.frustumCulled = false
      this.scene.add(mesh)
      return mesh
    })
    this.sky.frustumCulled = this.rim.frustumCulled = false
    this.sky.renderOrder = 1
    this.rim.renderOrder = 2
    // Vẽ sau cùng, chỉ mặt trước: không cần depth (vật liệu gốc ghi log depth, khác cảnh này).
    this.rim.material.depthTest = false
    this.scene.add(this.sky, this.rim)
  }

  /**
   * Dựng ô gốc và vẽ thử một lần vào `target` 1×1 (và ra canvas nếu `target` = null) để GPU biên dịch
   * shader ngay ở màn hình chào, không phải giữa lúc đang zoom (~60 ms).
   */
  prewarm(target: WebGLRenderTarget | null) {
    const now = performance.now()
    for (const node of this.roots) if (!node.ready) this.buildTile(node, now)
    const shown = [this.sky, this.rim, ...this.caps, ...[...this.tiles.values()].map((t) => t.mesh)]
    const before = shown.map((m) => m.visible)
    for (const m of shown) m.visible = true
    this.sky.scale.setScalar(this.camera.far * 0.5)
    const previous = this.gl.getRenderTarget()
    this.gl.setRenderTarget(target)
    this.gl.render(this.scene, this.camera)
    this.gl.setRenderTarget(previous)
    shown.forEach((m, i) => (m.visible = before[i]))
  }

  /** Có nên dùng bề mặt chi tiết ở khoảng cách này không (bán kính Trái Đất, có trễ). */
  shouldShow(distance: number): boolean {
    return distance < (this.active ? DETAIL_EXIT : DETAIL_ENTER)
  }

  /** Tắt: huỷ tải, giữ bộ nhớ đệm để quay lại ngay. */
  deactivate() {
    if (!this.active) return
    this.active = false
    this.images.cancelAll()
    this.dem.cancelAll()
    this.imagesShown = 0
    this.drawn = []
  }

  update(input: EarthSurfaceInput, now = performance.now()) {
    this.active = true
    const { position } = input
    this.syncCamera(input)
    this.syncLook(input, position.length() / EARTH_KM)

    const selection = selectTiles(this.roots, {
      camera: position,
      frustum: this.frustum,
      pxPerRad: input.heightPx / (2 * Math.tan((input.fov * Math.PI) / 360)),
      maxTexelPx: input.maxTexelPx,
    })
    this.wantImages.clear()
    this.wantDem.clear()
    for (const node of selection.draw) this.want(node, position)
    for (const node of selection.pending) this.want(node, position)
    this.images.update(this.wantImages, now)
    this.dem.update(this.wantDem, now)

    this.build(selection.pending, now)
    for (const t of this.tiles.values()) t.mesh.visible = false
    this.imagesShown = 0
    const stale: TileNode[] = []
    for (const node of selection.draw) {
      const t = this.tiles.get(node.key)!
      t.lastUsed = now
      t.mesh.visible = true
      t.mesh.position.copy(t.origin).sub(position)
      this.syncImage(t, now)
      if (this.bestDem(node) > t.demZoom) stale.push(node)
    }
    // Địa hình nét hơn vừa tải xong: dựng lại lưới.
    this.build(stale, now)
    for (const cap of this.caps) cap.position.copy(position).negate()
    this.drawn = selection.draw
    this.evict(now)
  }

  /** `air`: mức hiện của bầu trời riêng trong cảnh này (0 = nhường cho bầu trời nhìn từ mặt đất). */
  render(air = 1) {
    this.sky.material.uniforms.uOpacity.value = this.inside * air
    if (air <= 0) this.sky.visible = false
    this.gl.clearDepth()
    this.gl.render(this.scene, this.camera)
  }

  /** Độ cao mặt đất (km) tại vĩ độ / kinh độ (độ), theo DEM nét nhất đang có; chưa có = 0. */
  heightAt(latDeg: number, lonDeg: number): number {
    if (Math.abs(latDeg) > 85) return 0
    const [u, v] = lonLatToMercator(latDeg, lonDeg)
    for (let z = ELEVATION.maxZoom; z >= 0; z--) {
      const n = 2 ** z
      const x = Math.min(n - 1, Math.floor(u * n))
      const y = Math.min(n - 1, Math.floor(v * n))
      const data = this.dem.get(tileKey(z, x, y))
      if (data) return sampleHeight(data, ELEVATION.tileSize, u * n - x, v * n - y)
    }
    return 0
  }

  stats(): SurfaceStats {
    return {
      drawn: this.drawn.length,
      imagery: this.images.size,
      elevation: this.dem.size,
      inFlight: this.images.inFlight + this.dem.inFlight,
      offline: this.images.offline || this.dem.offline,
      showsImagery: this.active && this.imagesShown > 0 && this.shared.uImagery.value > 0,
    }
  }

  dispose() {
    this.images.dispose()
    this.dem.dispose()
    this.decoder.dispose()
    for (const t of this.tiles.values()) this.disposeTile(t)
    this.tiles.clear()
    for (const c of this.caps) {
      c.geometry.dispose()
      c.material.dispose()
    }
    this.sphere.dispose()
    this.sky.material.dispose()
    this.rim.material.dispose()
    this.placeholder.dispose()
  }

  private syncCamera({ position, quaternion, fov, aspect }: EarthSurfaceInput) {
    const cam = this.camera
    const d = position.length()
    const [lat, lon] = latLonFromDirection(position)
    const clearance = Math.max(0.05, d - EARTH_KM - this.heightAt(lat * DEG, lon * DEG))
    cam.fov = fov
    cam.aspect = aspect
    cam.near = Math.max(0.02, clearance * 0.12)
    // Tới chân trời, cộng phần núi cao nhất còn nhô lên sau chân trời.
    cam.far = Math.sqrt(Math.max(0, d * d - EARTH_KM * EARTH_KM)) + 420
    cam.quaternion.copy(quaternion)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)
    this.frustum.setFromProjectionMatrix(
      _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
  }

  /** Ánh sáng, mây, sương, trời theo độ cao: từ giống hệt quả cầu cũ sang cảnh gần mặt đất. */
  private syncLook(input: EarthSurfaceInput, distance: number) {
    const altitude = Math.max(0.001, (distance - 1) * EARTH_KM)
    const s = this.shared
    s.uDayMap.value = input.base.day
    s.uNightMap.value = input.base.night
    s.uCloudsMap.value = input.base.clouds
    s.uCloudOffset.value = input.cloudOffset
    s.uImagery.value = 1 - smoothstep(2_800, 6_500, altitude)
    s.uClouds.value = smoothstep(900, 4_500, altitude)
    s.uNear.value = 1 - smoothstep(150, 3_000, altitude)
    s.uNight.value = smoothstep(120, 1_800, altitude)
    _up.copy(input.position).normalize()
    const sun = s.uSunDir.value.copy(input.sun)
    if (input.steadyLight > 0) {
      // Tua nhanh: chuyển dần về ánh trưa tại chỗ, hơi lệch cho núi có bóng.
      _noon.set(-_up.z, 0.35, _up.x).normalize().multiplyScalar(0.55).add(_up).normalize()
      sun.lerp(_noon, input.steadyLight)
    }
    sun.normalize()
    const day = smoothstep(-0.16, 0.22, sun.dot(_up))
    s.uExposure.value = 1 / Math.min(1, Math.max(0.4, sun.dot(_up)))
    // Mật độ trung bình dọc đường nhìn: camera càng cao thì phần lớn quãng đường là chân không.
    const scale = 8.5
    const average = (scale * (1 - Math.exp(-altitude / scale))) / altitude
    s.uHaze.value.set(
      input.atmosphere ? 0.0085 * average : 0,
      0.9 * (1 - smoothstep(1_500, 6_000, altitude)),
      0.04 + 0.2 * day,
    )

    const inside = 1 - smoothstep(400, 2_600, altitude)
    this.sky.visible = input.atmosphere && inside > 0
    this.sky.scale.setScalar(this.camera.far * 0.97)
    const sky = this.sky.material.uniforms
    ;(sky.uUp.value as Vector3).copy(_up)
    ;(sky.uSunDir.value as Vector3).copy(sun)
    sky.uRadius.value = distance
    sky.uScaleHeight.value = (10 + 45 * smoothstep(60, 1_500, altitude)) / EARTH_KM
    this.inside = inside
    this.rim.visible = input.atmosphere && inside < 1
    this.rim.scale.setScalar(EARTH_KM * RIM_SCALE)
    this.rim.position.copy(input.position).negate()
    const rim = this.rim.material.uniforms
    ;(rim.uSunDir.value as Vector3).copy(sun)
    rim.uOpacity.value = 1 - inside
  }

  /** Ghi nhu cầu tải của một ô: ảnh đúng mức, DEM thô hơn, và một ô tổ tiên nếu chưa có gì gần. */
  private want(node: TileNode, camera: Vector3) {
    const priority = tileDistance(node, camera) / node.sizeKm
    const add = (wants: Map<string, number>, key: string, p: number) => {
      const old = wants.get(key)
      if (old === undefined || p < old) wants.set(key, p)
    }
    if (node.z >= IMAGERY.minZoom && this.shared.uImagery.value > 0) {
      add(this.wantImages, node.key, priority)
      const rough = node.z - 3
      if (rough >= IMAGERY.minZoom && this.bestImage(node) < rough) {
        add(this.wantImages, ancestorKey(node, rough), priority - 100)
      }
    }
    const demZoom = demZoomFor(node)
    add(this.wantDem, ancestorKey(node, demZoom), priority)
    if (demZoom >= 3 && this.bestDem(node) < demZoom - 3) {
      add(this.wantDem, ancestorKey(node, demZoom - 3), priority - 100)
    }
  }

  private bestImage(node: TileNode, from = node.z): number {
    for (let z = from; z >= IMAGERY.minZoom; z--) {
      if (this.images.has(ancestorKey(node, z))) return z
    }
    return -1
  }

  private bestDem(node: TileNode): number {
    for (let z = demZoomFor(node); z >= 0; z--) {
      if (this.dem.has(ancestorKey(node, z))) return z
    }
    return -1
  }

  private build(nodes: readonly TileNode[], now: number) {
    const end = performance.now() + BUILD_BUDGET_MS
    for (const node of nodes) {
      this.buildTile(node, now)
      // Gốc quadtree (16 ô) dựng hết ngay để không có frame nào thiếu mặt đất.
      if (node.z > MIN_TILE_ZOOM && performance.now() > end) return
    }
  }

  private buildTile(node: TileNode, now: number) {
    const { z, x, y } = node
    const demZoom = this.bestDem(node)
    let height: (u: number, v: number) => number = () => 0
    if (demZoom >= 0) {
      const dem = this.dem.get(ancestorKey(node, demZoom))!
      const [k, du, dv] = subTile(z, x, y, demZoom)
      height = (u, v) => sampleHeight(dem, ELEVATION.tileSize, du + u * k, dv + v * k)
    }
    const data = buildTileMesh(z, x, y, height)
    // Chưa có địa hình thật: giữ khoảng độ cao an toàn khi xét khuất.
    if (demZoom >= 0) {
      node.minHeight = data.minHeight
      node.maxHeight = data.maxHeight
    }
    const old = this.tiles.get(node.key)
    if (old) {
      const g = old.mesh.geometry
      ;(g.attributes.position as BufferAttribute).copyArray(data.positions).needsUpdate = true
      ;(g.attributes.normal as BufferAttribute).copyArray(data.normals).needsUpdate = true
      old.demZoom = demZoom
      return
    }
    const g = new BufferGeometry()
    g.setIndex(this.index)
    g.setAttribute('uv', this.uv)
    g.setAttribute('position', new BufferAttribute(data.positions, 3))
    g.setAttribute('normal', new BufferAttribute(data.normals, 3))
    g.setAttribute('baseUv', new BufferAttribute(data.baseUvs, 2))
    const mesh = new Mesh(g, createSurfaceMaterial(this.shared, this.placeholder))
    ;(mesh.material.uniforms.uOrigin.value as Vector3).copy(data.origin)
    mesh.frustumCulled = false
    mesh.visible = false
    this.scene.add(mesh)
    this.tiles.set(node.key, {
      node,
      mesh,
      origin: data.origin,
      demZoom,
      imageKey: null,
      previousKey: null,
      fadeStart: null,
      lastUsed: now,
    })
    node.ready = true
  }

  /** Gắn ảnh nét nhất đang có cho ô; ảnh mới hoà dần từ ảnh cũ. */
  private syncImage(t: TileMesh, now: number) {
    const { node } = t
    const z = this.bestImage(node)
    const key = z < 0 ? null : ancestorKey(node, z)
    if (t.fadeStart === null) {
      // Hiện lần đầu thay ô cha: hoà từ ảnh tổ tiên (cha đang hiện) nếu ảnh riêng đã có sẵn.
      const from = z === node.z ? this.bestImage(node, node.z - 1) : z
      t.previousKey = from < 0 ? null : ancestorKey(node, from)
      t.imageKey = key
      t.fadeStart = from === z ? now - IMAGE_FADE_MS : now
    } else if (key !== t.imageKey) {
      t.previousKey = t.imageKey
      t.imageKey = key
      t.fadeStart = now
    }
    const u = t.mesh.material.uniforms
    const fade = Math.min(1, (now - t.fadeStart) / IMAGE_FADE_MS)
    this.bindImage(node, u.uImageB, u.uRectB.value as Vector4, t.imageKey)
    this.bindImage(node, u.uImageA, u.uRectA.value as Vector4, fade < 1 ? t.previousKey : null)
    u.uFade.value = fade
    if (t.imageKey) this.imagesShown++
  }

  private bindImage(node: TileNode, slot: { value: unknown }, rect: Vector4, key: string | null) {
    const texture = key ? this.images.get(key) : undefined
    if (!texture) {
      slot.value = this.placeholder
      rect.w = 0
      return
    }
    slot.value = texture
    const [k, du, dv] = subTile(node.z, node.x, node.y, parseKey(key!)[0])
    rect.set(du, dv, k, 1)
  }

  private evict(now: number) {
    if (this.tiles.size <= MAX_MESHES) return
    const old = [...this.tiles.values()]
      .filter((t) => t.node.z > MIN_TILE_ZOOM && now - t.lastUsed > 1_000)
      .sort((a, b) => a.lastUsed - b.lastUsed)
    for (const t of old.slice(0, this.tiles.size - MAX_MESHES)) {
      t.node.ready = false
      this.tiles.delete(t.node.key)
      this.disposeTile(t)
    }
  }

  private disposeTile(t: TileMesh) {
    this.scene.remove(t.mesh)
    // Chỉ số và UV dùng chung mọi ô: gỡ ra trước để dispose không xoá buffer của ô khác.
    t.mesh.geometry.setIndex(null)
    t.mesh.geometry.deleteAttribute('uv')
    t.mesh.geometry.dispose()
    t.mesh.material.dispose()
  }
}
