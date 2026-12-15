import { describe, expect, it } from 'vitest'
import { CATALOG, getCatalogObject } from '@/features/objects/catalog'
import { galacticToScene, SUN_POSITION } from '@/features/objects/coordinates'

const len = (v: number[]) => Math.hypot(v[0], v[1], v[2])

describe('toạ độ thiên hà → cảnh', () => {
  it('l = 0 hướng về tâm thiên hà', () => {
    const p = galacticToScene({ l: 0, b: 0, distanceLy: 10_000 })
    expect(p[2]).toBeCloseTo(SUN_POSITION[2] - 100)
    expect(p[0]).toBeCloseTo(0)
  })

  it('b = 90° hướng về cực Bắc (+Y)', () => {
    const p = galacticToScene({ l: 123, b: 90, distanceLy: 1000 })
    expect(p[1]).toBeCloseTo(SUN_POSITION[1] + 10)
  })

  it('khoảng cách tới Mặt Trời giữ nguyên', () => {
    const p = galacticToScene({ l: 227.23, b: -8.89, distanceLy: 8.6 })
    const d = [p[0] - SUN_POSITION[0], p[1] - SUN_POSITION[1], p[2] - SUN_POSITION[2]]
    expect(len(d) * 100).toBeCloseTo(8.6, 6)
  })

  it('Sgr A* nằm ở tâm thiên hà (sai số < 5 ly)', () => {
    const sgr = getCatalogObject('sagittarius-a-star')!
    expect(len(sgr.position) * 100).toBeLessThan(5)
  })

  it('Mặt Trời cách tâm ≈ 26.670 ly', () => {
    expect(getCatalogObject('sun')!.distanceFromCenterLy).toBeCloseTo(26_670, -1)
  })

  it('mọi bản ghi có id duy nhất, có facts và nguồn gốc hợp lệ', () => {
    const ids = new Set(CATALOG.map((o) => o.id))
    expect(ids.size).toBe(CATALOG.length)
    for (const o of CATALOG) {
      expect(['observed', 'derived', 'simulated']).toContain(o.dataClass)
      for (const f of o.facts) expect(['observed', 'derived', 'simulated']).toContain(f.class)
      expect(o.description.length).toBeGreaterThan(10)
    }
  })
})
