import { describe, expect, it } from 'vitest'
import {
  altAz,
  horizonFrame,
  localSiderealDeg,
  precessToJ2000,
  refractionDeg,
  separationDeg,
} from '@/features/sky-view/astro/horizon'
import { moonEcliptic } from '@/features/sky-view/astro/moon'
import { computeSky, nextDarkOrBright, sunAltitude, uncovered } from '@/features/sky-view/astro/sky'
import stars from '@/data/bright-star-names.json'

const DEG = Math.PI / 180
const raDec = (ra: number, dec: number) => [
  Math.cos(dec * DEG) * Math.cos(ra * DEG),
  Math.cos(dec * DEG) * Math.sin(ra * DEG),
  Math.sin(dec * DEG),
]
const DELTA_T = 69_000

describe('Mặt Trăng', () => {
  it('khớp ví dụ 47.a của Meeus (12/04/1992, 0h TT)', () => {
    const m = moonEcliptic(-0.077221081451)
    expect(Math.abs(m.lon - 133.162655)).toBeLessThan(0.02)
    expect(Math.abs(m.lat + 3.229126)).toBeLessThan(0.02)
    expect(Math.abs(m.distanceKm - 368409.7)).toBeLessThan(60)
  })

  it('khớp phần sáng của ví dụ 48.a (0,6786)', () => {
    const s = computeSky(Date.UTC(1992, 3, 12) - DELTA_T, 0, 0)
    // Ví dụ tính địa tâm; nhìn từ mặt đất lệch tối đa ~1° góc pha.
    expect(Math.abs(s.moon.fraction - 0.6786)).toBeLessThan(0.01)
    expect(s.moon.waxing).toBe(true)
  })

  it('trăng tròn và trăng non đúng ngày', () => {
    // Trăng tròn 24/12/2026 01:28 UTC; trăng non 09/12/2026 00:52 UTC (USNO).
    expect(computeSky(Date.UTC(2026, 11, 24, 1, 28), 21, 105.8).moon.fraction).toBeGreaterThan(
      0.995,
    )
    expect(computeSky(Date.UTC(2026, 11, 9, 0, 52), 21, 105.8).moon.fraction).toBeLessThan(0.005)
  })
})

describe('nhật thực tại điểm cực đại đã công bố (NASA)', () => {
  it.each([
    ['08/04/2024', Date.UTC(2024, 3, 8, 18, 17, 20), 25.3, -104.1],
    ['12/08/2026', Date.UTC(2026, 7, 12, 17, 45, 54), 65.2, -25.2],
  ])('%s: Mặt Trăng che kín Mặt Trời', (_, ms, lat, lon) => {
    const s = computeSky(ms, lat, lon)
    expect(separationDeg(s.sun.direction, s.moon.direction)).toBeLessThan(0.05)
    expect(s.sunVisible).toBeLessThan(0.05)
    expect(s.sun.alt).toBeGreaterThan(20)
  })

  it('cùng lúc ở Santiago (ban ngày, ngoài vùng nhật thực) thì không', () => {
    const s = computeSky(Date.UTC(2024, 3, 8, 18, 17, 20), -33.4, -70.7)
    expect(s.sun.alt).toBeGreaterThan(20)
    expect(s.sunVisible).toBe(1)
  })
})

describe('chân trời', () => {
  it('giờ sao Greenwich khớp ví dụ 12.a của Meeus', () => {
    // 10/04/1987 0h UT: 13h10m46,3668s.
    const expected = (13 + 10 / 60 + 46.3668 / 3600) * 15
    expect(Math.abs(localSiderealDeg(Date.UTC(1987, 3, 10), 0) - expected)).toBeLessThan(0.001)
  })

  it('tuế sai: cực Bắc của năm 2050 nằm cách cực J2000 ~0,28°', () => {
    expect(separationDeg(precessToJ2000([0, 0, 1], 0.5), [0, 0, 1])).toBeCloseTo(0.278, 2)
  })

  it.each([
    [21.03, 105.85],
    [60, -30],
  ])('Sao Bắc Cực ở hướng Bắc, cao xấp xỉ vĩ độ (%d)', (lat, lon) => {
    const p = stars.stars.find((s) => s.en === 'Polaris')!
    for (let h = 0; h < 24; h += 3) {
      const a = altAz(raDec(p.ra, p.dec), horizonFrame(Date.UTC(2026, 11, 20, h), lat, lon))
      expect(Math.abs(a.alt - lat)).toBeLessThan(1)
      expect(Math.min(a.az, 360 - a.az)).toBeLessThan(2)
    }
  })

  it('phân điểm: Mặt Trời mọc gần chính Đông, lặn gần chính Tây', () => {
    const find = (from: number, rising: boolean) => {
      for (let t = from; ; t += 60_000) {
        const a = sunAltitude(t, 21, 105.8)
        const b = sunAltitude(t + 60_000, 21, 105.8)
        if (rising ? a < 0 && b >= 0 : a > 0 && b <= 0) return computeSky(t, 21, 105.8).sun.az
      }
    }
    const day = Date.UTC(2026, 2, 20, 17)
    expect(Math.abs(find(day, true) - 90)).toBeLessThan(1)
    expect(Math.abs(find(day + 8 * 3_600_000, false) - 270)).toBeLessThan(1)
  })

  it('khúc xạ nâng vật ở chân trời ~0,5° và gần như không ở thiên đỉnh', () => {
    expect(refractionDeg(0)).toBeCloseTo(0.48, 1)
    expect(Math.abs(refractionDeg(90))).toBeLessThan(0.001)
  })
})

describe('hành tinh', () => {
  it('Sao Mộc và Sao Thổ sát nhau ngày 21/12/2020', () => {
    const p = computeSky(Date.UTC(2020, 11, 21, 18, 20), 21, 105.8).planets
    const [j, s] = ['jupiter', 'saturn'].map((id) => p.find((b) => b.id === id)!)
    expect(separationDeg(j.direction, s.direction)).toBeLessThan(0.4)
    expect(j.magnitude).toBeLessThan(-1.7)
    expect(j.magnitude).toBeGreaterThan(-2.3)
  })

  it('Sao Kim, Sao Thuỷ không rời xa Mặt Trời', () => {
    for (let m = 0; m < 12; m++) {
      const s = computeSky(Date.UTC(2026, m, 10), 21, 105.8)
      const far = (id: string) =>
        separationDeg(s.planets.find((b) => b.id === id)!.direction, s.sun.direction)
      expect(far('venus')).toBeLessThan(48)
      expect(far('mercury')).toBeLessThan(29)
    }
  })
})

describe('tới đêm / tới ngày', () => {
  const noon = Date.UTC(2026, 11, 20, 5)
  it('Hà Nội: tối hẳn trong vài giờ sau trưa, rồi lại sáng', () => {
    const n = nextDarkOrBright(noon, 21, 105.8, true)
    expect(n.reached).toBe(true)
    expect((n.ms - noon) / 3_600_000).toBeGreaterThan(5)
    expect((n.ms - noon) / 3_600_000).toBeLessThan(9)
    const d = nextDarkOrBright(n.ms, 21, 105.8, false)
    expect(sunAltitude(d.ms, 21, 105.8)).toBeGreaterThan(19)
  })

  it('ngày vùng cực không có đêm', () => {
    expect(nextDarkOrBright(Date.UTC(2026, 5, 21), 78, 15, true).reached).toBe(false)
  })
})

it('phần đĩa còn lộ', () => {
  expect(uncovered(1, 1, 3)).toBe(1)
  expect(uncovered(1, 1.1, 0)).toBe(0)
  expect(uncovered(1, 1, 1)).toBeCloseTo(0.609, 2)
})
