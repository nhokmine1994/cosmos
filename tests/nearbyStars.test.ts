import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getCatalogObject } from '@/features/objects'
import { distanceLy } from '@/features/objects/coordinates'
import {
  absoluteG,
  distanceLyOf,
  gaiaScenePosition,
  NAMED_GAIA_STARS,
  parseRow,
  SELECTABLE_GAIA_STARS,
  teffFromBpRp,
  type GaiaRow,
} from '@/features/nearby-stars/model'
import { searchObjects } from '@/app/objectInfo'

const file = JSON.parse(
  readFileSync(resolve(__dirname, '../public/data/gaia-nearby.json'), 'utf-8'),
) as { stars: GaiaRow[]; license: string; query: string }

describe('sao lân cận Gaia DR3', () => {
  it('Proxima Centauri cách ~4,2–4,3 ly, đúng hướng l ≈ 313,9°, trùng vị trí danh mục gốc', () => {
    const proxima = NAMED_GAIA_STARS.find((s) => s.catalogId === 'proxima-centauri')!
    expect(proxima.distanceLy).toBeGreaterThan(4.2)
    expect(proxima.distanceLy).toBeLessThan(4.3)
    expect(proxima.l).toBeCloseTo(313.94, 1)
    expect(proxima.b).toBeCloseTo(-1.93, 1)
    const curated = getCatalogObject('proxima-centauri')!
    expect(distanceLy(proxima.position, curated.position)).toBeLessThan(0.05)
    // Proxima trùng danh mục gốc → không tạo mục chọn riêng.
    expect(SELECTABLE_GAIA_STARS.some((s) => s.sourceId === proxima.sourceId)).toBe(false)
  })

  it('file tĩnh: đủ sao, đúng điều kiện truy vấn, có Proxima và ghi nguồn', () => {
    expect(file.stars.length).toBeGreaterThan(2000)
    expect(file.license).toContain('ESA/Gaia/DPAC')
    expect(file.query).toContain('parallax > 50')
    const stars = file.stars.map(parseRow)
    expect(stars.every((s) => s.parallax > 50 && distanceLyOf(s) < 66)).toBe(true)
    const proxima = stars.find((s) => s.sourceId === '5853498713190525696')!
    expect(distanceLy(gaiaScenePosition(proxima), [0, 0.2, 266.7])).toBeCloseTo(4.25, 1)
  })

  it('sao có tên khớp khoảng cách đã biết', () => {
    const byEn = (name: string) => SELECTABLE_GAIA_STARS.find((s) => s.name === name)
    const barnard = SELECTABLE_GAIA_STARS.find((s) => s.sourceId === '4472832130942575872')!
    expect(barnard.distanceLy).toBeCloseTo(5.96, 1)
    expect(SELECTABLE_GAIA_STARS.length).toBeGreaterThanOrEqual(18)
    expect(byEn('Tau Ceti')?.distanceLy).toBeCloseTo(11.9, 0)
  })

  it('nhiệt độ ước tính từ BP−RP và cấp sao tuyệt đối', () => {
    expect(teffFromBpRp(0.82)).toBe(5770)
    expect(teffFromBpRp(3.8)).toBe(2850)
    expect(teffFromBpRp(1.2)).toBeLessThan(teffFromBpRp(1.0))
    // Mặt Trời ở 10 pc (thị sai 100 mas): cấp tuyệt đối = cấp biểu kiến.
    expect(absoluteG({ g: 4.67, parallax: 100 })).toBeCloseTo(4.67, 5)
  })

  it('tìm được sao Gaia bằng tên Việt / Anh', () => {
    const barnard = 'gaia-4472832130942575872'
    expect(searchObjects('Barnard', []).map((r) => r.item.id)).toContain(barnard)
    expect(searchObjects("Barnard's Star", [])[0]?.item.id).toBe(barnard)
    expect(searchObjects('Sao Teegarden', [])[0]?.item.id).toMatch(/^gaia-/)
    expect(searchObjects("Teegarden's Star", [])[0]?.item.id).toMatch(/^gaia-/)
  })
})
