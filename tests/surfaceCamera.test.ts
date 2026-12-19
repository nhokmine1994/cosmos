import { Matrix4, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import {
  MAX_TILT,
  maxTilt,
  MIN_RANGE,
  SurfaceCameraModel,
  type SurfaceView,
} from '@/engine/camera/SurfaceCameraModel'
import { parseCameraView, parseSettings } from '@/features/persistence/snapshot'
import { DEFAULT_SETTINGS } from '@/stores/useAppStore'

const VIEW = { fovRad: Math.PI / 3, heightPx: 1080, responsiveness: 1 }
const IDLE = {
  keys: new Set<string>(),
  pressed: new Set<string>(),
  rotateX: 0,
  rotateY: 0,
  panX: 0,
  panY: 0,
  wheel: 0,
}
const HANOI: SurfaceView = { lat: 21.03, lon: 105.85, range: 0.01, heading: 0, tilt: 0 }

function run(m: SurfaceCameraModel, seconds: number, input: Partial<typeof IDLE> = {}) {
  m.update({ ...IDLE, ...input }, 1 / 60, VIEW)
  for (let t = 0; t < seconds; t += 1 / 60) m.update(IDLE, 1 / 60, VIEW)
}

describe('surface camera', () => {
  it('takes over from orbit without moving or turning', () => {
    const m = new SurfaceCameraModel(() => 0)
    const position = new Vector3(1.2, 0.7, -1.1)
    const q = new Quaternion().setFromRotationMatrix(
      new Matrix4().lookAt(position, new Vector3(), new Vector3(0, 1, 0)),
    )
    m.syncFrom(position, q)
    expect(m.position.distanceTo(position)).toBeLessThan(1e-9)
    expect(m.quaternion.angleTo(q)).toBeLessThan(1e-6)
  })

  it('looks straight down at the target and stops at the closest range', () => {
    const m = new SurfaceCameraModel(() => 0)
    m.goTo(HANOI, 0)
    m.update(IDLE, 1 / 60, VIEW)
    const down = new Vector3(0, 0, -1).applyQuaternion(m.quaternion)
    expect(down.dot(m.position.clone().normalize())).toBeCloseTo(-1, 6)
    run(m, 4, { wheel: -20_000 })
    expect(m.now.range).toBeCloseTo(MIN_RANGE, 6)
  })

  it('drags the ground with the pointer: right → west, down → north', () => {
    const m = new SurfaceCameraModel(() => 0)
    m.goTo(HANOI, 0)
    run(m, 3, { rotateX: 100, rotateY: 50 })
    expect(m.now.lon).toBeLessThan(HANOI.lon)
    expect(m.now.lat).toBeGreaterThan(HANOI.lat)
  })

  it('limits tilt by altitude', () => {
    expect(maxTilt(0.001)).toBe(MAX_TILT)
    expect(maxTilt(1)).toBeCloseTo(12)
    const m = new SurfaceCameraModel(() => 0)
    m.goTo({ ...HANOI, range: 1, tilt: 80 }, 0)
    expect(m.now.tilt).toBeCloseTo(12)
  })

  it('never goes below the terrain', () => {
    const peak = 8.8 / 6371
    const m = new SurfaceCameraModel((lat) => (lat < 21 ? peak : 0))
    m.goTo({ ...HANOI, lat: 21.001, range: 3 / 6371, tilt: 80 }, 0)
    for (let i = 0; i < 120; i++) {
      m.update(IDLE, 1 / 60, VIEW)
      const lat = (Math.asin(m.position.y / m.position.length()) * 180) / Math.PI
      expect(m.position.length() - 1).toBeGreaterThan(lat < 21 ? peak : 0)
    }
  })

  it('flies over a high arc to a distant place and lands exactly', () => {
    const m = new SurfaceCameraModel(() => 0)
    m.goTo(HANOI, 0)
    const there = { lat: 36.1, lon: -112.1, range: 0.004, heading: 30, tilt: 60 }
    m.goTo(there, 3)
    expect(m.snapshot().lon).toBeCloseTo(there.lon)
    let highest = 0
    for (let i = 0; i < 200; i++) {
      m.update(IDLE, 1 / 60, VIEW)
      highest = Math.max(highest, m.now.range)
    }
    expect(highest).toBeGreaterThan(0.3)
    expect(m.flying).toBe(false)
    const end = m.snapshot()
    expect(end.lat).toBeCloseTo(there.lat)
    expect(end.lon).toBeCloseTo(there.lon)
    expect(end.tilt).toBeCloseTo(there.tilt)
  })
})

describe('surface view in saved data', () => {
  const base = { scale: 'system', anchor: 'earth', position: [0, 0, 0.01], target: [0, 0, 0] }

  it('round-trips a ground view and still accepts old views', () => {
    const view = { ...base, surface: HANOI }
    expect(parseCameraView(JSON.parse(JSON.stringify(view)))).toEqual(view)
    expect(parseCameraView(base)).toEqual(base)
  })

  it('rejects a damaged ground view', () => {
    expect(() => parseCameraView({ ...base, surface: { ...HANOI, lat: 200 } })).toThrow()
    expect(() => parseCameraView({ ...base, surface: { lat: 1 } })).toThrow()
  })

  it('reads settings files from before "detailed Earth"', () => {
    const old: Record<string, unknown> = { ...DEFAULT_SETTINGS }
    delete old.earthDetail
    expect(parseSettings(old, DEFAULT_SETTINGS).earthDetail).toBe(true)
    expect(parseSettings({ ...old, earthDetail: false }, DEFAULT_SETTINGS).earthDetail).toBe(false)
  })
})
