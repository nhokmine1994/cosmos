import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { searchObjects } from '@/app/objectInfo'
import {
  AU_PER_LY,
  SYSTEM_ENTER_UNITS,
  SYSTEM_EXIT_AU,
  UNITS_PER_AU,
} from '@/engine/camera/systemScale'
import {
  bodyById,
  bodyDistances,
  bodyFacts,
  formatAu,
  formatDays,
  orbitalPeriodDays,
  rotationPeriodDays,
} from '@/features/solar-system'
import { BODIES, moonDisplayFactor } from '@/features/solar-system/model/solarSystem'
import {
  generatePlanetTexture,
  generateRingTexture,
} from '@/features/solar-system/textures/planetTextures'
import { poleQuaternion } from '@/features/solar-system/view/bodyObjects'

describe('thang đo camera', () => {
  it('1 AU theo đơn vị cảnh (100 ly) khớp số AU trong một năm ánh sáng', () => {
    expect(UNITS_PER_AU * AU_PER_LY * 100).toBeCloseTo(1, 12)
  })
  it('ngưỡng ra lớn hơn ngưỡng vào (có trễ, không chập chờn)', () => {
    expect(SYSTEM_EXIT_AU * UNITS_PER_AU).toBeGreaterThan(SYSTEM_ENTER_UNITS * 1.1)
  })
})

describe('thông tin thiên thể', () => {
  it('chu kỳ quỹ đạo theo Kepler III', () => {
    expect(orbitalPeriodDays(bodyById('earth')!)).toBeCloseTo(365.25, 0)
    expect(orbitalPeriodDays(bodyById('jupiter')!)! / 365.25).toBeCloseTo(11.86, 1)
    expect(orbitalPeriodDays(bodyById('moon')!)).toBeCloseTo(27.32, 1)
  })
  it('chu kỳ tự quay: Sao Kim quay ngược', () => {
    expect(rotationPeriodDays(bodyById('earth')!) * 24).toBeCloseTo(23.93, 1)
    expect(rotationPeriodDays(bodyById('venus')!)).toBeLessThan(-200)
  })
  it('xung đối lớn của Sao Hoả 2003: cách Trái Đất ~0,373 AU', () => {
    const d = bodyDistances('mars', Date.UTC(2003, 7, 27, 10))
    expect(d.earthAu).toBeCloseTo(0.3727, 2)
  })
  it('định dạng thời gian và khoảng cách', () => {
    expect(formatDays(0.5)).toMatch(/giờ$/)
    expect(formatDays(27.3)).toMatch(/ngày$/)
    expect(formatDays(4332)).toMatch(/năm$/)
    expect(formatAu(0.00257)).toMatch(/km$/)
    expect(formatAu(5.2)).toMatch(/AU$/)
  })
  it('dữ kiện có bán kính + chu kỳ quỹ đạo', () => {
    const labels = bodyFacts(bodyById('mars')!).map((f) => f.label)
    expect(labels.slice(0, 2)).toEqual(['Bán kính', 'Chu kỳ quỹ đạo'])
  })
})

describe('tìm kiếm chung', () => {
  it('tìm hành tinh theo tên tiếng Việt không dấu và tiếng Anh', () => {
    expect(searchObjects('sao hoa', [])[0].item.id).toBe('mars')
    expect(searchObjects('jupiter', [])[0].item.id).toBe('jupiter')
  })
  it('tìm theo loại: "vệ tinh" ra các vệ tinh, "hành tinh" ra hành tinh', () => {
    const moons = searchObjects('vệ tinh', [], 20).map((r) => r.item.id)
    expect(moons).toEqual(expect.arrayContaining(['moon', 'io', 'titan']))
    const planets = searchObjects('hanh tinh', [], 20).map((r) => r.item.id)
    expect(planets).toEqual(expect.arrayContaining(['earth', 'neptune']))
  })
  it('Mặt Trời chỉ xuất hiện một lần', () => {
    expect(searchObjects('mat troi', [], 20).filter((r) => r.item.id === 'sun')).toHaveLength(1)
  })
})

describe('hình học hiển thị', () => {
  it('trục Y cục bộ của thiên thể trùng cực Bắc IAU', () => {
    for (const b of BODIES) {
      const y = new Vector3(0, 1, 0).applyQuaternion(poleQuaternion(b.pole))
      expect(y.distanceTo(new Vector3(...b.pole).normalize())).toBeLessThan(1e-9)
    }
  })
  it('hệ số khoảng cách vệ tinh: 1 ở thang thật, > 1 khi phóng đại', () => {
    const moon = bodyById('moon')!
    const a = 384_400 / 149_597_870.7
    expect(moonDisplayFactor(moon, bodyById('earth')!, a, 0)).toBe(1)
    expect(moonDisplayFactor(moon, bodyById('earth')!, a, 1)).toBeGreaterThan(1)
  })
})

describe('texture thủ tục', () => {
  it('đúng kích thước, đục hoàn toàn, có tương phản, sinh lại giống hệt', () => {
    const a = generatePlanetTexture({ key: 'earth', width: 32, height: 16 })
    expect(a.length).toBe(32 * 16 * 4)
    expect(a.filter((_, i) => i % 4 === 3).every((v) => v === 255)).toBe(true)
    const reds = a.filter((_, i) => i % 4 === 0)
    expect(Math.max(...reds) - Math.min(...reds)).toBeGreaterThan(40)
    expect(generatePlanetTexture({ key: 'earth', width: 32, height: 16 })).toEqual(a)
  })
  it('vành Sao Thổ có khe Cassini (độ đục thấp)', () => {
    const ring = generateRingTexture(200)
    const alphaAt = (u: number) => ring[Math.round(u * 199) * 4 + 3]
    expect(alphaAt(0.61)).toBeLessThan(40)
    expect(alphaAt(0.4)).toBeGreaterThan(200)
  })
})
