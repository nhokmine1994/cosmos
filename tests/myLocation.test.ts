import { Quaternion, Vector3 } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerSystemNavigator, type CameraView } from '@/engine/camera'
import { registerCameraRig } from '@/engine/camera/rigApi'
import { directionFromLatLon } from '@/features/earth-surface'
import { requestMyLocation, viewRangeKm } from '@/features/my-location/locate'
import { groundDistanceKm, revealsLocation, storableView } from '@/features/my-location/privacyView'
import { captureSession } from '@/features/persistence'
import { locateOnce } from '@/services/geolocation'
import { useLocationStore } from '@/stores/useLocationStore'
import { useUiStore } from '@/stores/useUiStore'

const ME = { lat: 11.94037, lon: 108.45829, accuracyM: 40 }
const RAD = Math.PI / 180
const SPIN = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 1.1)

function surfaceView(lat: number, lon: number): CameraView {
  return {
    scale: 'system',
    anchor: 'earth',
    position: [0, 0, 0.0121],
    target: [0, 0, 0],
    surface: { lat, lon, range: 0.002, heading: 0, tilt: 0 },
  }
}
/** Nhìn từ quỹ đạo, camera ngay trên một điểm. */
function orbitView(lat: number, lon: number): CameraView {
  const p = directionFromLatLon(lat * RAD, lon * RAD, new Vector3())
    .multiplyScalar(0.03)
    .applyQuaternion(SPIN)
  return { scale: 'system', anchor: 'earth', position: p.toArray(), target: [0, 0, 0] }
}
function geolocation(answer: (ok: PositionCallback, fail: PositionErrorCallback) => void) {
  return {
    getCurrentPosition: vi.fn((ok: PositionCallback, fail?: PositionErrorCallback | null) =>
      answer(ok, fail!),
    ),
  } as unknown as Geolocation
}
const failWith = (code: number) =>
  geolocation((_, fail) => fail({ code } as GeolocationPositionError))

beforeEach(() => {
  useLocationStore.setState({ location: null, marked: false, locating: false })
  registerSystemNavigator({
    bodyPosition: () => true,
    bodyRadius: () => 0.012,
    focusDistance: () => 0.048,
    surface: () => ({ frame: (q) => void q.copy(SPIN), heightAt: () => 0 }),
    hostId: () => 'sun',
  })
})
afterEach(() => {
  registerCameraRig(null)
  registerSystemNavigator(null)
  useUiStore.getState().closeConfirm()
  vi.unstubAllGlobals()
})

describe('geolocation service', () => {
  it('returns a fix, or a reason instead of throwing', async () => {
    const ok = geolocation((done) =>
      done({ coords: { latitude: 1, longitude: 2, accuracy: 30 } } as GeolocationPosition),
    )
    expect(await locateOnce(ok)).toEqual({ ok: true, fix: { lat: 1, lon: 2, accuracyM: 30 } })
    expect(await locateOnce(failWith(1))).toEqual({ ok: false, reason: 'denied' })
    expect(await locateOnce(failWith(2))).toEqual({ ok: false, reason: 'unavailable' })
    expect(await locateOnce(failWith(3))).toEqual({ ok: false, reason: 'timeout' })
    const broken = geolocation(() => {
      throw new Error('blocked by policy')
    })
    expect(await locateOnce(broken)).toEqual({ ok: false, reason: 'unavailable' })
  })

  it('widens the view when the position is rough', () => {
    expect(viewRangeKm(20)).toBe(12)
    expect(viewRangeKm(25_000)).toBe(75)
    expect(viewRangeKm(5e6)).toBe(400)
  })
})

describe('my location button', () => {
  it('explains first and only asks the browser after the user continues', async () => {
    const geo = failWith(1)
    vi.stubGlobal('navigator', { geolocation: geo })
    requestMyLocation()
    const confirm = useUiStore.getState().confirm
    expect(confirm?.tone).toBe('neutral')
    expect(geo.getCurrentPosition).not.toHaveBeenCalled()
    confirm!.onConfirm()
    await vi.waitFor(() => expect(useLocationStore.getState().locating).toBe(false))
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1)
    expect(useLocationStore.getState().location).toBeNull()
  })
})

describe('location privacy', () => {
  it('measures ground distance', () => {
    expect(groundDistanceKm({ lat: 21.03, lon: 105.85 }, { lat: 10.78, lon: 106.7 })).toBeCloseTo(
      1143,
      -1,
    )
  })

  it('recognises views that give the position away', () => {
    expect(revealsLocation(surfaceView(ME.lat, ME.lon), null)).toBe(false)
    expect(revealsLocation(surfaceView(ME.lat + 0.2, ME.lon), ME)).toBe(true)
    expect(revealsLocation(orbitView(ME.lat, ME.lon), ME)).toBe(true)
    expect(revealsLocation(orbitView(40, -74), ME)).toBe(false)
    expect(revealsLocation({ ...orbitView(ME.lat, ME.lon), anchor: 'mars' } as never, ME)).toBe(
      false,
    )
  })

  it('saves a generic Earth view near the user, also after the mark is removed', () => {
    let view = surfaceView(ME.lat, ME.lon)
    registerCameraRig({ getView: () => view } as never)
    useLocationStore.getState().setLocation(ME)
    useLocationStore.getState().clearMark()
    expect(storableView()?.masked).toBe(true)
    const saved = JSON.stringify(captureSession())
    expect(saved).not.toContain('surface')
    expect(saved).not.toContain('11.94')
    view = { ...surfaceView(40.7, -74) }
    expect(storableView()).toEqual({ view, masked: false })
  })
})
