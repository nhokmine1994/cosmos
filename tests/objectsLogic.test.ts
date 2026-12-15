import { describe, expect, it } from 'vitest'
import { getCatalogObject } from '@/features/objects/catalog'
import { focusDistance, focusFlightSeconds, focusPose } from '@/features/objects/focus'
import { formatLightYears } from '@/features/objects/format'
import { labelDistance } from '@/features/objects/labelDistance'
import { layoutLabels } from '@/utils/screen/labelLayout'
import { markerAppearance, pickRadiusPx } from '@/features/objects/markerAppearance'
import { pickCandidate } from '@/utils/screen/picking'

describe('picking', () => {
  const c = (id: string, x: number, y: number, depth = 1, radius = 10) => ({
    id,
    x,
    y,
    depth,
    radius,
  })

  it('returns null when nothing is within the radius', () => {
    expect(pickCandidate([c('a', 100, 100)], 200, 200)).toBeNull()
  })

  it('picks the nearest candidate on screen', () => {
    expect(pickCandidate([c('a', 100, 100), c('b', 106, 100)], 105, 100)).toBe('b')
  })

  it('prefers the one closer to the camera when screen distances tie', () => {
    expect(pickCandidate([c('far', 100, 100, 50), c('near', 100, 100, 2)], 101, 100)).toBe('near')
  })
})

describe('labels', () => {
  it('keeps the higher-priority label when two overlap', () => {
    const shown = layoutLabels([
      { id: 'low', x: 0, y: 0, width: 80, height: 18, priority: 0.5 },
      { id: 'high', x: 10, y: 4, width: 80, height: 18, priority: 0.9 },
      { id: 'apart', x: 300, y: 0, width: 80, height: 18, priority: 0.1 },
    ])
    expect([...shown].sort()).toEqual(['apart', 'high'])
  })

  it('prominent objects get labels from farther away', () => {
    expect(labelDistance(1)).toBeGreaterThan(labelDistance(0.5))
  })
})

describe('markers', () => {
  it('nebula markers grow as the camera approaches, within a cap', () => {
    const neb = { kind: 'nebula' as const, sizeLy: 24, prominence: 0.9 }
    const far = markerAppearance(neb, 100, 600, 900).sizePx
    const near = markerAppearance(neb, 0.5, 600, 900).sizePx
    expect(near).toBeGreaterThan(far)
    expect(markerAppearance(neb, 0.001, 600, 900).sizePx).toBeLessThanOrEqual(900 * 0.6)
  })

  it('faint objects fade from afar but never vanish', () => {
    const star = { kind: 'star' as const, sizeLy: 0, prominence: 0.6 }
    expect(markerAppearance(star, 10, 600, 900).alpha).toBe(1)
    const far = markerAppearance(star, 5000, 600, 900).alpha
    expect(far).toBeGreaterThan(0.2)
    expect(far).toBeLessThan(1)
  })

  it('pick radius has a minimum for tiny markers', () => {
    expect(pickRadiusPx(4)).toBe(10)
    expect(pickRadiusPx(60)).toBe(30)
  })
})

describe('focus', () => {
  const sun = getCatalogObject('sun')!
  const orion = getCatalogObject('orion-nebula')!

  it('ends at focusDistance from the object, on the camera side', () => {
    const pose = focusPose(sun, [0, 420, 640])
    const [x, y, z] = pose.position
    const [sx, sy, sz] = sun.position
    expect(Math.hypot(x - sx, y - sy, z - sz)).toBeCloseTo(focusDistance(sun), 6)
    expect(pose.target).toEqual(sun.position)
    expect(y).toBeGreaterThan(sy)
  })

  it('frames nebulae by their size', () => {
    expect(focusDistance(orion)).toBeGreaterThan(focusDistance(sun))
  })

  it('works when the camera is exactly on the object', () => {
    const pose = focusPose(sun, sun.position)
    expect(pose.position.every(Number.isFinite)).toBe(true)
  })

  it('flight time grows with the distance ratio but is capped', () => {
    expect(focusFlightSeconds(1, 1)).toBe(1.2)
    expect(focusFlightSeconds(1000, 0.3)).toBeGreaterThan(focusFlightSeconds(10, 0.3))
    expect(focusFlightSeconds(1e12, 1e-6)).toBe(4)
  })
})

describe('format', () => {
  it('formats light years in Vietnamese', () => {
    expect(formatLightYears(4.24)).toBe('4,24 năm ánh sáng')
    expect(formatLightYears(26670)).toBe('26.670 năm ánh sáng')
  })
})
