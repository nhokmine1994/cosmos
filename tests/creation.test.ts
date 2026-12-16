import { describe, expect, it } from 'vitest'
import {
  cascadeIds,
  defaultPlanet,
  defaultStar,
  duplicateObject,
  generateSystemPlanets,
  planetOrbitError,
  starPlacementError,
} from '@/features/creation/model/factory'
import { commit, EMPTY_HISTORY, redo, undo, upsert } from '@/features/creation/model/history'
import { parseCreations, readStoredCreations } from '@/features/creation/model/parse'
import {
  generateMoons,
  minPeriapsisAu,
  orbitalPeriodDays,
  starMass,
} from '@/features/creation/model/physics'
import { SUN_POSITION } from '@/features/objects/coordinates'
import type { CreatedPlanet, CreatedStar } from '@/types/creation'
import { ValidationError } from '@/utils/validate'
import { searchObjects } from '@/app/objectInfo'
import { createdEntity, createdName, createdRows } from '@/features/creation/info'

const STAR: CreatedStar = {
  ...defaultStar([10, 0, 200], []),
  id: 'cs-test',
  name: 'Aurora',
  luminosity: 1,
  radiusSolar: 1,
}

describe('creation physics', () => {
  it('Kepler III: 1 AU quanh 1 M☉ = 1 năm; khối lượng từ độ sáng', () => {
    expect(orbitalPeriodDays(1, 1)).toBeCloseTo(365.25, 6)
    expect(orbitalPeriodDays(4, 1)).toBeCloseTo(8 * 365.25, 6)
    expect(starMass(1)).toBeCloseTo(1, 9)
    expect(starMass(1e4)).toBeGreaterThan(10)
    expect(starMass(1e-6)).toBe(0.08)
  })

  it('vệ tinh tất định theo id, xa dần, ngoài hành tinh mẹ', () => {
    const p: CreatedPlanet = { ...defaultPlanet('sun', 'Mặt Trời', null, []), id: 'cp1', moons: 3 }
    const a = generateMoons(p)
    expect(a).toEqual(generateMoons({ ...p, color: '#ffffff', orbit: { ...p.orbit, aAu: 9 } }))
    expect(a.map((m) => m.id)).toEqual(['cp1-m1', 'cp1-m2', 'cp1-m3'])
    const r = p.radiusEarth * 6371
    expect(a[0].aKm).toBeGreaterThan(5 * r)
    expect(a[1].aKm).toBeGreaterThan(a[0].aKm)
    expect(a[0].ratePerDay).toBeGreaterThan(a[1].ratePerDay)
    a.forEach((m) => expect(m.color).toMatch(/^#[0-9a-f]{6}$/))
  })
})

describe('creation factory', () => {
  it('sinh hành tinh cho hệ sao: đủ số, không chồng, ngoài sao, tất định', () => {
    const planets = generateSystemPlanets(STAR, 8)
    expect(planets).toHaveLength(8)
    expect(generateSystemPlanets(STAR, 8)).toEqual(planets)
    for (let k = 1; k < planets.length; k++) {
      expect(planets[k].orbit.aAu).toBeGreaterThan(planets[k - 1].orbit.aAu * 1.4)
    }
    planets.forEach((p) => {
      expect(p.hostId).toBe(STAR.id)
      expect(planetOrbitError(p, STAR)).toBeNull()
    })
    expect(planets[0].name).toBe('Aurora b')
    expect(new Set(planets.map((p) => p.surface)).size).toBeGreaterThan(2)
  })

  it('kiểm tra vị trí sao: ngoài thiên hà, gần Mặt Trời, gần sao khác', () => {
    expect(starPlacementError([0, 0, 600], [])).toMatch(/ngoài/)
    expect(starPlacementError([0, 50, 100], [])).toMatch(/ngoài/)
    const nearSun: [number, number, number] = [
      SUN_POSITION[0] + 0.01,
      SUN_POSITION[1],
      SUN_POSITION[2],
    ]
    expect(starPlacementError(nearSun, [])).toMatch(/Mặt Trời/)
    expect(starPlacementError([10.01, 0, 200], [STAR])).toMatch(/Aurora/)
    expect(starPlacementError([10.01, 0, 200], [STAR], STAR.id)).toBeNull()
    expect(starPlacementError([10.1, 0, 200], [STAR])).toBeNull()
  })

  it('quỹ đạo quá sát sao chủ bị chặn', () => {
    const p = defaultPlanet(STAR.id, STAR.name, STAR, [])
    expect(planetOrbitError(p, STAR)).toBeNull()
    const close = { ...p, orbit: { ...p.orbit, aAu: minPeriapsisAu(1) * 0.9 } }
    expect(planetOrbitError(close, STAR)).toMatch(/sát sao chủ/)
    expect(planetOrbitError({ ...p, orbit: { ...p.orbit, aAu: 1, e: 0.9 } }, STAR)).toMatch(/Cận/)
  })

  it('hành tinh mặc định đặt ngoài hành tinh xa nhất', () => {
    const first = defaultPlanet('sun', 'Mặt Trời', null, [])
    const second = defaultPlanet('sun', 'Mặt Trời', null, [first])
    expect(second.orbit.aAu).toBeCloseTo(first.orbit.aAu * 1.6, 2)
    expect(second.name).not.toBe(first.name)
  })

  it('nhân bản: hành tinh lệch pha; sao kèm hành tinh, cách đủ xa', () => {
    const planets = generateSystemPlanets(STAR, 3)
    const objects = [STAR, ...planets]
    const [pc] = duplicateObject(objects, planets[0].id)!
    expect(pc.id).not.toBe(planets[0].id)
    expect((pc as CreatedPlanet).orbit.phaseDeg).toBe((planets[0].orbit.phaseDeg + 60) % 360)
    const copies = duplicateObject(objects, STAR.id)!
    expect(copies).toHaveLength(4)
    const star = copies[0] as CreatedStar
    expect(star.name).toBe('Aurora (bản sao)')
    expect(starPlacementError(star.position, objects)).toBeNull()
    copies.slice(1).forEach((p) => expect((p as CreatedPlanet).hostId).toBe(star.id))
    expect(copies[1].name).toBe('Aurora (bản sao) b')
  })

  it('xoá sao kéo theo hành tinh của nó', () => {
    const planets = generateSystemPlanets(STAR, 2)
    const other = defaultPlanet('sun', 'Mặt Trời', null, [])
    expect(cascadeIds([STAR, ...planets, other], STAR.id)).toEqual([
      STAR.id,
      ...planets.map((p) => p.id),
    ])
    expect(cascadeIds([STAR, ...planets, other], other.id)).toEqual([other.id])
  })
})

describe('creation history', () => {
  it('commit / undo / redo theo thứ tự, có nhãn; commit mới xoá redo', () => {
    const p = defaultPlanet('sun', 'Mặt Trời', null, [])
    let h = commit(EMPTY_HISTORY, [p], 'Tạo A')
    h = commit(h, upsert(h.objects, [{ ...p, radiusEarth: 3 }]), 'Sửa A')
    expect(h.past).toHaveLength(2)
    const u = undo(h)!
    expect(u.label).toBe('Sửa A')
    expect((u.history.objects[0] as CreatedPlanet).radiusEarth).toBe(p.radiusEarth)
    const r = redo(u.history)!
    expect((r.history.objects[0] as CreatedPlanet).radiusEarth).toBe(3)
    const u2 = undo(undo(r.history)!.history)!
    expect(u2.history.objects).toEqual([])
    expect(undo(u2.history)).toBeNull()
    const branched = commit(u2.history, [p], 'Tạo lại')
    expect(redo(branched)).toBeNull()
  })

  it('giữ tối đa 100 bước', () => {
    let h = EMPTY_HISTORY
    for (let k = 0; k < 130; k++) h = commit(h, [], `b${k}`)
    expect(h.past.length).toBeLessThanOrEqual(100)
  })
})

describe('creation parse', () => {
  const planets = generateSystemPlanets(STAR, 2)

  it('khứ hồi JSON', () => {
    const objects = [STAR, ...planets, defaultPlanet('sun', 'Mặt Trời', null, [])]
    expect(parseCreations(JSON.parse(JSON.stringify(objects)))).toEqual(objects)
  })

  it('báo đúng trường sai', () => {
    const bad = [{ ...STAR, luminosity: -1 }]
    expect(() => parseCreations(bad)).toThrow(ValidationError)
    expect(() => parseCreations(bad)).toThrow(/creations\[0\]\.luminosity/)
    expect(() => parseCreations([{ ...planets[0], color: 'red' }])).toThrow(/color/)
    expect(() => parseCreations([{ ...planets[0], id: 'a b' }])).toThrow(/id/)
    expect(() => parseCreations([{ kind: 'comet' }])).toThrow(/kind/)
  })

  it('bỏ hành tinh mồ côi và mã trùng', () => {
    const orphan = { ...planets[0], id: 'x1', hostId: 'missing' }
    const out = parseCreations([STAR, STAR, ...planets, orphan])
    expect(out.map((o) => o.id)).toEqual([STAR.id, ...planets.map((p) => p.id)])
  })

  it('đọc dữ liệu đã lưu: bỏ mục hỏng, giữ mục tốt', () => {
    expect(readStoredCreations([STAR, { kind: 'star' }, planets[0]])).toEqual([STAR, planets[0]])
    expect(readStoredCreations('rác')).toEqual([])
  })
})

describe('creation info', () => {
  const planet: CreatedPlanet = {
    ...defaultPlanet(STAR.id, STAR.name, STAR, []),
    id: 'cp-test',
    name: 'Aurora b',
    moons: 2,
  }
  const objects = [STAR, planet]

  it('tra sao, hành tinh và vệ tinh sinh kèm theo id', () => {
    expect(createdEntity('cs-test', objects)?.kind).toBe('star')
    const p = createdEntity('cp-test', objects)
    expect(p?.kind === 'planet' && p.host?.id).toBe('cs-test')
    const m = createdEntity('cp-test-m2', objects)
    expect(m?.kind === 'moon' && createdName(m)).toBe('Aurora b II')
    expect(createdEntity('cp-test-m3', objects)).toBeUndefined()
    expect(createdEntity('nope', objects)).toBeUndefined()
  })

  it('dữ kiện hành tinh có chu kỳ theo Kepler III quanh sao chủ', () => {
    const p = createdEntity('cp-test', objects)!
    const rows = createdRows(p, objects)
    expect(rows.find((r) => r.label === 'Sao chủ')?.value).toBe('Aurora')
    expect(rows.some((r) => r.label === 'Chu kỳ quỹ đạo')).toBe(true)
    expect(createdRows(createdEntity('cs-test', objects)!, objects).at(-1)?.value).toBe('1')
  })

  it('tìm kiếm gồm đối tượng tự tạo', () => {
    expect(searchObjects('aurora b', objects)[0].item.id).toBe('cp-test')
    expect(searchObjects('tu tao', objects, 20).map((r) => r.item.id)).toEqual(
      expect.arrayContaining(['cs-test', 'cp-test', 'cp-test-m1']),
    )
    expect(searchObjects('sao hoa', objects)[0].item.id).toBe('mars')
  })
})
