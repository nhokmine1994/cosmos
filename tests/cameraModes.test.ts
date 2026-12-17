import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { ViewInfo } from '@/engine/camera/FreeCameraModel'
import type { FrameInput } from '@/engine/camera/InputController'
import { OrbitCameraModel, SIDE_PHI, TOP_PHI } from '@/engine/camera/OrbitCameraModel'

const VIEW: ViewInfo = { fovRad: Math.PI / 3, heightPx: 1080, responsiveness: 1 }

function emptyInput(patch: Partial<FrameInput> = {}): FrameInput {
  return {
    rotateX: 0,
    rotateY: 0,
    panX: 0,
    panY: 0,
    wheel: 0,
    keys: new Set(),
    pressed: new Set(),
    ...patch,
  }
}

function makeOrbit() {
  const orbit = new OrbitCameraModel({
    minRadius: 1,
    maxDistance: 2000,
    maxTargetDistance: 500,
  })
  const cam = new PerspectiveCamera(60, 16 / 9, 0.1, 1e5)
  cam.position.set(0, 300, 400)
  cam.lookAt(0, 0, 0)
  orbit.syncFrom(cam, new Vector3(0, 0, 0))
  return { orbit, cam }
}

describe('OrbitCameraModel modes (Top, Side, Follow)', () => {
  it('smoothly converges to TOP_PHI and locks vertical tilt in Top View', () => {
    const { orbit } = makeOrbit()
    orbit.setPhiLock(TOP_PHI)
    for (let i = 0; i < 120; i++) {
      orbit.update(emptyInput({ rotateY: 50, keys: new Set(['KeyQ']) }), 1 / 60, VIEW)
    }
    expect(orbit.phi).toBeCloseTo(TOP_PHI, 2)
    expect(orbit.phiGoal).toBe(TOP_PHI)
  })

  it('smoothly converges to SIDE_PHI (edge-on) and allows horizontal rotation in Side View', () => {
    const { orbit } = makeOrbit()
    const initialTheta = orbit.theta
    orbit.setPhiLock(SIDE_PHI)
    for (let i = 0; i < 120; i++) {
      orbit.update(emptyInput({ rotateX: 2, rotateY: 80 }), 1 / 60, VIEW)
    }
    expect(orbit.phi).toBeCloseTo(SIDE_PHI, 2)
    expect(orbit.theta).not.toBeCloseTo(initialTheta, 1)
  })

  it('locks pan and KeyR reset when panLocked (Follow mode) is enabled', () => {
    const { orbit } = makeOrbit()
    orbit.target.set(10, 20, 30)
    orbit.targetGoal.set(10, 20, 30)
    orbit.panLocked = true

    orbit.update(emptyInput({ panX: 100, panY: -80, pressed: new Set(['KeyR']) }), 1 / 60, VIEW)
    expect(orbit.targetGoal.x).toBe(10)
    expect(orbit.targetGoal.y).toBe(20)
    expect(orbit.targetGoal.z).toBe(30)
  })

  it('rotateAzimuth shifts both theta and thetaGoal immediately for orbital follow tracking', () => {
    const { orbit } = makeOrbit()
    const before = orbit.theta
    orbit.rotateAzimuth(0.25)
    expect(orbit.theta).toBeCloseTo(before + 0.25, 6)
    expect(orbit.thetaGoal).toBeCloseTo(before + 0.25, 6)
  })
})
