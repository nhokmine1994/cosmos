import { beforeEach, describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import data from '@/data/exoplanets.json'
import { objectName, objectSubtitle, searchObjects } from '@/app/objectInfo'
import { systemDirectory } from '@/features/creation/directory'
import { starPlacementError } from '@/features/creation/model/factory'
import { EARTH_RADIUS_KM, KM_PER_AU } from '@/features/creation/model/physics'
import {
  EXO_SYSTEMS,
  exoPlanetDescription,
  exoPlanetRows,
  exoStarDescription,
  getExoPlanet,
  getExoSystem,
  STANDALONE_EXO_STARS,
} from '@/features/exoplanets'
import { habitableZoneText } from '@/features/exoplanets/info'
import { getCatalogObject, SUN_POSITION } from '@/features/objects'
import { buildSystemModel } from '@/features/solar-system'
import { compactScale } from '@/features/solar-system/model/exoModel'
import {
  computeSystemState,
  createSystemState,
  type SystemModel,
} from '@/features/solar-system/model/solarSystem'
import { J2000_MS, MS_PER_DAY } from '@/features/solar-system/ephemeris/time'
import { setLang } from '@/i18n'

const planets = EXO_SYSTEMS.flatMap((s) => s.planets)
const modelOf = (id: string) => buildSystemModel(id, [])!
const stateAt = (model: SystemModel, ms: number, exaggeration = 0) => {
  const state = createSystemState(model.bodies.length)
  computeSystemState(ms, exaggeration, state, model)
  return state
}
const at = (a: Float64Array, i: number) => new Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2])
const degrees = (a: Vector3, b: Vector3) => (a.angleTo(b) * 180) / Math.PI

beforeEach(() => setLang('vi'))

describe('dữ liệu', () => {
  it('15 hệ, 48 hành tinh, mã không trùng, xếp từ gần tới xa', () => {
    expect(EXO_SYSTEMS).toHaveLength(15)
    expect(planets).toHaveLength(48)
    const ids = [...EXO_SYSTEMS.map((s) => s.id), ...planets.map((p) => p.id)]
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[\w.*+-]{1,64}$/)
    const d = EXO_SYSTEMS.map((s) => s.distanceLy)
    expect(d).toEqual([...d].sort((a, b) => a - b))
  })
  it('chu kỳ, khoảng cách và khối lượng sao khớp định luật Kepler III (sai < 10 %)', () => {
    for (const s of EXO_SYSTEMS)
      for (const p of s.planets) {
        const years = Math.sqrt(p.aAu ** 3 / s.star.massSolar)
        expect(Math.abs((years * 365.25) / p.periodDays - 1), p.name).toBeLessThan(0.1)
      }
  })
  it('sao đã có trong app dùng lại mã và vị trí cũ', () => {
    expect(STANDALONE_EXO_STARS).toHaveLength(12)
    expect(getExoSystem('proxima-centauri')!.position).toEqual(
      getCatalogObject('proxima-centauri')!.position,
    )
    expect(objectName('gaia-4472832130942575872')).toBe('Sao Barnard')
  })
  it('khoảng cách trong cảnh khớp dữ liệu', () => {
    for (const s of STANDALONE_EXO_STARS) {
      const d = Math.hypot(...s.position.map((v, k) => v - SUN_POSITION[k])) * 100
      expect(d).toBeCloseTo(s.distanceLy, 3)
    }
  })
  it('ghi nguồn', () => expect(data.doi).toBe('10.26133/NEA13'))
})

describe('chuyển động', () => {
  it('sau đúng một chu kỳ, hành tinh về chỗ cũ', () => {
    const t0 = Date.UTC(2026, 11, 19)
    for (const s of EXO_SYSTEMS) {
      const model = modelOf(s.id)
      const a = stateAt(model, t0).truePositions
      s.planets.forEach((p, k) => {
        const b = stateAt(model, t0 + p.periodDays * MS_PER_DAY).truePositions
        expect(degrees(at(a, k + 1), at(b, k + 1)), p.name).toBeLessThan(0.1)
      })
    }
  })
  it('lúc đi qua trước sao, hành tinh nằm về phía Mặt Trời', () => {
    const normal = new Vector3(...modelOf('exo-trappist-1').bodies[0].pole).normalize()
    let timed = 0
    for (const s of EXO_SYSTEMS) {
      const model = modelOf(s.id)
      const earthward = new Vector3(...SUN_POSITION)
        .sub(new Vector3(...s.position))
        .projectOnPlane(normal)
      s.planets.forEach((p, k) => {
        if (p.conjunctionJd === null) return
        timed++
        const ms = J2000_MS + (p.conjunctionJd - 2_451_545) * MS_PER_DAY
        const pos = at(stateAt(model, ms).truePositions, k + 1)
        expect(degrees(pos, earthward), p.name).toBeLessThan(1)
      })
    }
    expect(timed).toBeGreaterThan(30)
  })
})

describe('thang kích thước', () => {
  it('không có hai thiên thể nào chạm nhau, ở cả hai thang', () => {
    for (const s of EXO_SYSTEMS) {
      const { bodies } = modelOf(s.id)
      for (const key of ['radiusAu', 'exaggeratedRadiusAu'] as const) {
        s.planets.forEach((p, k) => {
          const peri = p.aAu * (1 - (p.e ?? 0))
          expect(bodies[0][key] + bodies[k + 1][key], p.name).toBeLessThan(peri)
          const q = s.planets[k + 1]
          if (!q) return
          const gap = q.aAu * (1 - (q.e ?? 0)) - p.aAu * (1 + (p.e ?? 0))
          expect(bodies[k + 1][key] + bodies[k + 2][key], `${p.name}/${q.name}`).toBeLessThan(gap)
        })
      }
    }
  })
  it('thang phóng đại không nhỏ hơn thật; hệ rộng không bị co', () => {
    for (const s of EXO_SYSTEMS)
      for (const b of modelOf(s.id).bodies)
        expect(b.exaggeratedRadiusAu).toBeGreaterThanOrEqual(b.radiusAu)
    expect(compactScale(getExoSystem('exo-hr-8799')!)).toBe(1)
    expect(compactScale(getExoSystem('exo-trappist-1')!)).toBeLessThan(0.1)
  })
  it('bán kính thật theo số đo', () => {
    const b = modelOf('exo-trappist-1').bodies[1]
    expect(b.radiusAu).toBeCloseTo((1.116 * EARTH_RADIUS_KM) / KM_PER_AU, 10)
  })
})

describe('danh bạ hệ sao', () => {
  it('tìm được sao chủ của hành tinh và hệ gần nhất', () => {
    expect(systemDirectory.hostOf('exo-trappist-1-e')).toBe('exo-trappist-1')
    expect(systemDirectory.hostOf('exo-proxima-b')).toBe('proxima-centauri')
    expect(systemDirectory.hostOf('earth')).toBe('sun')
    for (const s of EXO_SYSTEMS) {
      const p = new Vector3(...s.position).add(new Vector3(0.001, 0, 0))
      expect(systemDirectory.nearestHost(p, 0.005)).toBe(s.id)
    }
  })
  it('không cho đặt sao tự tạo sát một hệ có thật', () => {
    const { position } = getExoSystem('exo-trappist-1')!
    expect(starPlacementError([...position], [])).toContain('TRAPPIST-1')
  })
})

describe('thông tin', () => {
  it('phần minh hoạ luôn được nói rõ', () => {
    for (const lang of ['vi', 'en'] as const) {
      setLang(lang)
      const word = lang === 'vi' ? 'minh hoạ' : 'illustrative'
      for (const s of EXO_SYSTEMS) expect(exoStarDescription(s)).toContain(word)
      for (const p of planets) {
        expect(exoPlanetDescription(p)).toContain(word)
        expect(exoPlanetRows(p).at(-1)!.value).toContain(word)
        expect(exoPlanetRows(p).at(-1)!.dataClass).toBe('simulated')
      }
    }
  })
  it('giá trị ước tính không ghi là quan sát', () => {
    const radius = (id: string) =>
      exoPlanetRows(getExoPlanet(id)!).find((r) => r.label === 'Bán kính')!
    expect(radius('exo-trappist-1-b').dataClass).toBe('observed')
    expect(radius('exo-proxima-b')).toMatchObject({ dataClass: 'derived' })
    expect(radius('exo-proxima-b').value).toContain('ước tính')
    const mass = exoPlanetRows(getExoPlanet('exo-proxima-b')!).find((r) => r.label === 'Khối lượng')
    expect(mass!.value).toMatch(/^≥/)
  })
  it('hành tinh còn tranh cãi có ghi chú', () => {
    expect(exoPlanetDescription(getExoPlanet('exo-kepler-452-b')!)).toContain('tranh cãi')
    expect(exoPlanetDescription(getExoPlanet('exo-trappist-1-e')!)).not.toContain('tranh cãi')
  })
  it('vùng có thể ở: Trái Đất trong, Sao Kim ngoài', () => {
    expect(habitableZoneText(1)).toBe('trong vùng có thể ở')
    expect(habitableZoneText(1.91)).toBe('')
    const zone = getExoSystem('exo-trappist-1')!.planets.filter(
      (p) => habitableZoneText(p.insolation) === 'trong vùng có thể ở',
    )
    expect(zone.map((p) => p.letter).join('')).toBe('efg')
  })
  it('loại hành tinh: 55 Cancri e là đá nóng chảy, không phải hành tinh khí', () => {
    expect(getExoPlanet('exo-55-cnc-e')!.look).toMatchObject({ class: 'rocky', surface: 'lava' })
    expect(getExoPlanet('exo-k2-18-b')!.look.class).toBe('sub-neptune')
    expect(getExoPlanet('exo-51-peg-b')!.look.class).toBe('giant')
    expect(objectSubtitle('exo-lhs-1140-b')).toContain('Siêu Trái Đất')
    expect(objectSubtitle('exo-trappist-1-e')).toContain('Cỡ Trái Đất')
  })
  it('tìm theo tên, tên Archive và loại; hai thứ tiếng', () => {
    const top = (q: string) => searchObjects(q, [])[0]?.item.id
    expect(top('trappist')).toBe('exo-trappist-1')
    expect(top('TRAPPIST-1 e')).toBe('exo-trappist-1-e')
    expect(top('KOI-351 b')).toBe('exo-kepler-90-b')
    expect(top('dimidium')).toBe('exo-51-peg-b')
    expect(top('proxima')).toBe('proxima-centauri')
    expect(top('hệ hành tinh')).toMatch(/^exo-/)
    expect(objectSubtitle('exo-trappist-1')).toBe('Sao · 7 hành tinh')
    expect(objectSubtitle('proxima-centauri')).toContain('2 hành tinh')
    setLang('en')
    expect(objectSubtitle('exo-trappist-1')).toBe('Star · 7 planets')
    expect(objectName('gaia-4472832130942575872')).toBe("Barnard's Star")
  })
})
