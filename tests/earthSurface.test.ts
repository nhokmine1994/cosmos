import { Frustum, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { EARTH_KM, MAX_TILE_ZOOM } from '@/features/earth-surface/config'
import {
  directionFromLatLon,
  latLonFromDirection,
  lonLatToMercator,
  mercatorLat,
  subTile,
  tileAt,
} from '@/features/earth-surface/tiles/mercator'
import { createRoots, selectTiles, type TileNode } from '@/features/earth-surface/tiles/selectTiles'
import { decodeTerrarium, sampleHeight } from '@/features/earth-surface/tiles/terrarium'
import { buildTileMesh, TILE_VERTICES, tileIndices } from '@/features/earth-surface/tiles/tileMesh'
import { MissingTileError, TileQueue } from '@/features/earth-surface/tiles/TileQueue'
import { isOccluded } from '@/features/solar-system/view/SystemMarkers'

const RAD = Math.PI / 180

describe('mercator', () => {
  it('finds the slippy-map tile of Hanoi', () => {
    expect(tileAt(21.0278, 105.8342, 10)).toEqual({ z: 10, x: 813, y: 450 })
  })

  it('round-trips latitude and direction', () => {
    const [, v] = lonLatToMercator(27.9881, 86.925)
    expect(mercatorLat(v) / RAD).toBeCloseTo(27.9881, 9)
    const d = directionFromLatLon(-33.9 * RAD, 151.2 * RAD, new Vector3())
    const [lat, lon] = latLonFromDirection(d)
    expect(lat / RAD).toBeCloseTo(-33.9, 9)
    expect(lon / RAD).toBeCloseTo(151.2, 9)
  })

  it('maps a tile into its ancestor', () => {
    expect(subTile(5, 13, 6, 3)).toEqual([0.25, 0.25, 0.5])
    expect(subTile(5, 13, 6, 5)).toEqual([1, 0, 0])
  })
})

describe('terrarium', () => {
  it('decodes metres to kilometres and clamps the sea floor', () => {
    const h = decodeTerrarium(new Uint8ClampedArray([137, 219, 68, 255, 100, 0, 0, 255]))
    expect(h[0]).toBeCloseTo(2.523265625, 6)
    expect(h[1]).toBe(0)
  })

  it('interpolates between pixel centres', () => {
    const data = new Float32Array([0, 1, 2, 3])
    expect(sampleHeight(data, 2, 0.5, 0.5)).toBeCloseTo(1.5)
    expect(sampleHeight(data, 2, 0, 0)).toBe(0)
    expect(sampleHeight(data, 2, 1, 1)).toBe(3)
  })
})

describe('tile mesh', () => {
  it('lies on the sphere with outward normals when flat', () => {
    const m = buildTileMesh(6, 50, 28, () => 0)
    const p = new Vector3()
    const n = new Vector3()
    for (let i = 0; i < 33 * 33; i += 37) {
      p.fromArray(m.positions, i * 3).add(m.origin)
      n.fromArray(m.normals, i * 3)
      expect(p.length()).toBeCloseTo(EARTH_KM, 2)
      expect(n.dot(p.normalize())).toBeCloseTo(1, 5)
    }
  })

  it('tilts normals away from a slope that rises to the east', () => {
    const m = buildTileMesh(10, 813, 450, (u) => u * 5)
    const mid = 16 * 33 + 16
    const n = new Vector3().fromArray(m.normals, mid * 3)
    const lon = 105.99 * RAD
    const east = new Vector3(-Math.sin(lon), 0, -Math.cos(lon))
    expect(n.dot(east)).toBeLessThan(-0.05)
    expect(m.maxHeight).toBeCloseTo(5, 3)
  })

  it('joins neighbouring tiles exactly and has valid indices', () => {
    const h = (u: number, v: number) => 1 + u * 0 + v * 0
    const a = buildTileMesh(8, 100, 90, h)
    const b = buildTileMesh(8, 101, 90, h)
    const pa = new Vector3().fromArray(a.positions, (5 * 33 + 32) * 3).add(a.origin)
    const pb = new Vector3().fromArray(b.positions, 5 * 33 * 3).add(b.origin)
    expect(pa.distanceTo(pb)).toBeLessThan(0.001)
    expect(Math.max(...tileIndices())).toBe(TILE_VERTICES - 1)
  })
})

describe('tile selection', () => {
  function look(lat: number, lon: number, altitudeKm: number) {
    const camera = directionFromLatLon(lat * RAD, lon * RAD, new Vector3()).multiplyScalar(
      EARTH_KM + altitudeKm,
    )
    const cam = new PerspectiveCamera(60, 16 / 9, 0.1, 20_000)
    cam.quaternion.copy(
      new Quaternion().setFromRotationMatrix(
        new Matrix4().lookAt(camera, new Vector3(), new Vector3(0, 1, 0)),
      ),
    )
    cam.updateMatrixWorld(true)
    const frustum = new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    return { camera, frustum, pxPerRad: 1080 / (2 * Math.tan(30 * RAD)), maxTexelPx: 1.5 }
  }

  /** Dựng ngay mọi ô đang chờ, lặp tới khi ổn định. */
  function converge(input: ReturnType<typeof look>) {
    const roots = createRoots()
    for (let i = 0; i < 40; i++) {
      const s = selectTiles(roots, input)
      if (s.pending.length === 0) return s.draw
      s.pending.forEach((n) => (n.ready = true))
    }
    throw new Error('did not converge')
  }

  it('keeps the parent until its visible children are ready', () => {
    const roots = createRoots()
    roots.forEach((r) => (r.ready = true))
    const s = selectTiles(roots, look(21, 105.8, 500))
    expect(s.pending.length).toBeGreaterThan(0)
    expect(s.draw.every((n) => n.z === 2)).toBe(true)
    expect(s.draw.length).toBeGreaterThan(0)
  })

  it('reaches the deepest level near the ground, under 250 tiles, with no overlap', () => {
    for (const altitude of [2, 50, 800, 6000]) {
      const draw = converge(look(21, 105.8, altitude))
      expect(draw.length).toBeLessThan(250)
      const keys = new Set(draw.map((n) => n.key))
      const hasAncestor = (n: TileNode) =>
        Array.from({ length: n.z }, (_, z) => `${z}/${n.x >> (n.z - z)}/${n.y >> (n.z - z)}`).some(
          (k) => keys.has(k),
        )
      expect(draw.some(hasAncestor)).toBe(false)
      if (altitude === 2) expect(Math.max(...draw.map((n) => n.z))).toBe(MAX_TILE_ZOOM)
    }
  })

  it('covers the point under the camera and skips the far side', () => {
    const draw = converge(look(21, 105.8, 50))
    const under = draw.filter((n) => {
      const t = tileAt(21, 105.8, n.z)
      return t.x === n.x && t.y === n.y
    })
    expect(under).toHaveLength(1)
    const far = directionFromLatLon(-21 * RAD, -74.2 * RAD, new Vector3())
    expect(draw.every((n) => n.dir.dot(far) < 0)).toBe(true)
  })
})

describe('tile queue', () => {
  const tick = () => new Promise((r) => setTimeout(r, 0))
  const wants = (...keys: string[]) => new Map(keys.map((k, i) => [k, i]))

  it('loads by priority within the parallel limit and caches', async () => {
    const started: string[] = []
    const resolvers: (() => void)[] = []
    const q = new TileQueue<string>({
      maxConcurrent: 2,
      maxEntries: 10,
      load: (k) => {
        started.push(k)
        return new Promise((r) => resolvers.push(() => r(k)))
      },
    })
    q.update(
      new Map([
        ['c', 3],
        ['a', 1],
        ['b', 2],
      ]),
      0,
    )
    expect(started).toEqual(['a', 'b'])
    resolvers[0]()
    await tick()
    q.update(wants('a', 'b', 'c'), 10)
    expect(q.get('a')).toBe('a')
    expect(started).toEqual(['a', 'b', 'c'])
  })

  it('aborts tiles that are no longer wanted', () => {
    let aborted = false
    const q = new TileQueue<string>({
      maxConcurrent: 2,
      maxEntries: 10,
      load: (_, signal) => {
        signal.addEventListener('abort', () => (aborted = true))
        return new Promise(() => {})
      },
    })
    q.update(wants('a'), 0)
    q.update(wants(), 100)
    expect(aborted).toBe(false)
    q.update(wants(), 1_000)
    expect(aborted).toBe(true)
    expect(q.inFlight).toBe(0)
    q.dispose()
  })

  it('goes offline after repeated failures, probes slowly, and recovers', async () => {
    let up = false
    const load = vi.fn(async (k: string) => {
      if (!up) throw new TypeError('Failed to fetch')
      return k
    })
    const q = new TileQueue<string>({ maxConcurrent: 4, maxEntries: 10, load })
    const keys = wants('a', 'b', 'c', 'd', 'e')
    q.update(keys, 0)
    await tick()
    expect(q.offline).toBe(true)
    q.update(keys, 100)
    expect(load).toHaveBeenCalledTimes(4)
    up = true
    q.update(keys, 60_000)
    expect(load).toHaveBeenCalledTimes(5)
    await tick()
    expect(q.offline).toBe(false)
    q.update(keys, 60_010)
    expect(q.size).toBe(1)
    expect(q.inFlight).toBe(4)
    q.dispose()
  })

  it('does not treat a missing tile as a lost connection', async () => {
    const load = vi.fn(() => Promise.reject<string>(new MissingTileError('404')))
    const q = new TileQueue<string>({ maxConcurrent: 9, maxEntries: 10, load })
    const keys = wants('a', 'b', 'c', 'd', 'e', 'f')
    q.update(keys, 0)
    await tick()
    q.update(keys, 60_000)
    expect(q.offline).toBe(false)
    expect(load).toHaveBeenCalledTimes(6)
  })

  it('evicts the oldest entries above the cap and releases them', async () => {
    const released: string[] = []
    const q = new TileQueue<string>({
      maxConcurrent: 9,
      maxEntries: 2,
      load: async (k) => k,
      release: (v) => released.push(v),
    })
    q.update(wants('a', 'b', 'c'), 0)
    await tick()
    q.update(wants(), 1)
    q.update(wants(), 5_000)
    expect(q.size).toBe(2)
    expect(released).toHaveLength(1)
  })
})

describe('marker occlusion', () => {
  it('hides what is behind the near body, not what is beside or in front', () => {
    expect(isOccluded(0, 0, -10, 0, 0, -2, 1)).toBe(true)
    expect(isOccluded(10, 0, -10, 0, 0, -2, 1)).toBe(false)
    expect(isOccluded(0, 0, -0.5, 0, 0, -2, 1)).toBe(false)
    expect(isOccluded(0, 0, 10, 0, 0, -2, 1)).toBe(false)
  })
})
