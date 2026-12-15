import { describe, expect, it } from 'vitest'
import { galacticToScene, SUN_POSITION } from '@/features/objects/coordinates'
import { eclipticToScene, raDecToScene } from '@/features/solar-system/ephemeris/frames'
import {
  eclipticLongitude,
  planetPositionEcliptic,
  solveKepler,
} from '@/features/solar-system/ephemeris/kepler'
import { centuriesSinceJ2000, J2000_MS } from '@/features/solar-system/ephemeris/time'
import {
  BODIES,
  BODY_INDEX,
  bodyPositionAt,
  computeSystemState,
  createSystemState,
  SOLAR_SYSTEM,
} from '@/features/solar-system/model/solarSystem'

const orbit = (id: string) => SOLAR_SYSTEM.planets.find((p) => p.id === id)!.orbit
const angleDeg = (a: readonly number[], b: readonly number[]) => {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  return (Math.acos(dot / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI
}
const NORTH = eclipticToScene([0, 0, 1])
/** Chiếu lên mặt phẳng hoàng đạo (pha trăng xác định theo kinh độ, bỏ vĩ độ). */
const flat = (v: readonly number[]) => {
  const d = v[0] * NORTH[0] + v[1] * NORTH[1] + v[2] * NORTH[2]
  return v.map((x, k) => x - d * NORTH[k])
}
/** Độ lệch góc nhỏ nhất giữa hai kinh độ. */
const lonDiff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

describe('Kepler', () => {
  it('solves M = E − e·sin E', () => {
    for (const e of [0, 0.2, 0.6, 0.95]) {
      for (const M of [0.1, 1, 2.5, -2]) {
        const E = solveKepler(M, e)
        const back = E - e * Math.sin(E)
        expect(Math.atan2(Math.sin(back - M), Math.cos(back - M))).toBeCloseTo(0, 10)
      }
    }
  })

  it('Earth–Moon barycentre at J2000.0 matches the known position', () => {
    // Trái Đất nhật tâm 2000-01-01 12:00 TT ≈ (−0,177; 0,967; 0) AU, hoàng đạo J2000.
    const [x, y, z] = planetPositionEcliptic(orbit('earth'), 0)
    expect(x).toBeCloseTo(-0.177, 2)
    expect(y).toBeCloseTo(0.967, 2)
    expect(Math.abs(z)).toBeLessThan(1e-4)
  })

  it.each([
    ['mars', '2020-10-13T23:00Z'],
    ['jupiter', '2023-11-03T05:00Z'],
    ['saturn', '2023-08-27T08:00Z'],
    ['uranus', '2023-11-13T17:00Z'],
    ['neptune', '2023-09-19T11:00Z'],
  ])('%s at opposition (%s) lines up with Earth', (id, iso) => {
    const T = centuriesSinceJ2000(Date.parse(iso))
    const planet = eclipticLongitude(planetPositionEcliptic(orbit(id), T))
    const earth = eclipticLongitude(planetPositionEcliptic(orbit('earth'), T))
    expect(lonDiff(planet, earth)).toBeLessThan(1)
  })

  it('orbital periods follow from the mean motion (Earth ≈ 365,25 d)', () => {
    const year =
      (36525 / SOLAR_SYSTEM.planets.find((p) => p.id === 'earth')!.orbit.perCentury.L) * 360
    expect(year).toBeCloseTo(365.25, 1)
  })
})

describe('frames', () => {
  it('north galactic pole maps to scene +Y, galactic centre to −Z', () => {
    const ngp = raDecToScene(192.85948, 27.12825)
    expect(ngp[1]).toBeCloseTo(1, 5)
    const gc = raDecToScene(266.40499, -28.93617)
    expect(angleDeg(gc, [0, 0, -1])).toBeLessThan(0.1)
  })

  it('agrees with the galaxy catalog coordinates (Sirius)', () => {
    const fromEq = raDecToScene(101.28716, -16.71612)
    const p = galacticToScene({ l: 227.23, b: -8.89, distanceLy: 100 })
    const fromGal = [p[0] - SUN_POSITION[0], p[1] - SUN_POSITION[1], p[2] - SUN_POSITION[2]]
    expect(angleDeg(fromEq, fromGal)).toBeLessThan(0.05)
  })
})

describe('system state', () => {
  it('Moon is opposite the Sun at full moon and towards it at new moon', () => {
    const at = (iso: string) => {
      const ms = Date.parse(iso)
      const earth = bodyPositionAt('earth', ms)
      const moon = bodyPositionAt('moon', ms)
      return { earth, off: moon.map((v, k) => v - earth[k]) }
    }
    const full = at('2024-01-25T17:54Z')
    expect(angleDeg(flat(full.off), flat(full.earth))).toBeLessThan(3)
    const fresh = at('2024-01-11T11:57Z')
    expect(angleDeg(flat(fresh.off), flat(fresh.earth.map((v) => -v)))).toBeLessThan(3)
  })

  it('Earth–Moon distance is realistic (356–407 thousand km)', () => {
    for (let k = 0; k < 30; k++) {
      const ms = J2000_MS + k * 86_400_000 * 1.7
      const e = bodyPositionAt('earth', ms)
      const m = bodyPositionAt('moon', ms)
      const km = Math.hypot(m[0] - e[0], m[1] - e[1], m[2] - e[2]) * 149_597_870.7
      expect(km).toBeGreaterThan(356_000)
      expect(km).toBeLessThan(407_000)
    }
  })

  it('exaggerated scale keeps planets in place and moons outside their planet', () => {
    const s = createSystemState()
    const ms = Date.parse('2026-12-15T00:00Z')
    computeSystemState(ms, 1, s)
    BODIES.forEach((b, i) => {
      if (b.kind === 'planet') {
        for (let k = 0; k < 3; k++) expect(s.positions[i * 3 + k]).toBe(s.truePositions[i * 3 + k])
      }
      if (b.kind === 'moon') {
        const p = b.parentIndex
        const d = Math.hypot(
          s.positions[i * 3] - s.positions[p * 3],
          s.positions[i * 3 + 1] - s.positions[p * 3 + 1],
          s.positions[i * 3 + 2] - s.positions[p * 3 + 2],
        )
        expect(d).toBeGreaterThan(s.radii[p] * 1.5)
      }
    })
    // Thang thật: bán kính đúng giá trị vật lý.
    computeSystemState(ms, 0, s)
    expect(s.radii[BODY_INDEX.get('earth')!] * 149_597_870.7).toBeCloseTo(6371, 0)
  })

  it('any date computes quickly (jump is instant)', () => {
    const s = createSystemState()
    const t0 = performance.now()
    for (let k = 0; k < 1000; k++) computeSystemState(Date.UTC(1800 + (k % 250), 0, 1), 1, s)
    expect((performance.now() - t0) / 1000).toBeLessThan(0.5)
  })
})
