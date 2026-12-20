import { beforeEach, describe, expect, it } from 'vitest'
import data from '@/data/facts.json'
import type { CameraView } from '@/engine/camera'
import { EXO_SYSTEMS } from '@/features/exoplanets'
import {
  answer,
  BODY_PLACES,
  placeKey,
  placeOf,
  question,
  sourcesOf,
  topicsFor,
  type Place,
} from '@/features/facts'
import { SUN_POSITION } from '@/features/objects'
import { setLang } from '@/i18n'
import { useUiStore } from '@/stores/useUiStore'

type GalaxyView = Extract<CameraView, { scale: 'galaxy' }>
type SystemView = Extract<CameraView, { scale: 'system' }>
type Vec3 = [number, number, number]

const galaxy = (position: Vec3, target: Vec3, mode: GalaxyView['mode'] = 'orbit'): CameraView => ({
  scale: 'galaxy',
  mode,
  position,
  target,
})
const system = (anchor: string, distance: number, extra: Partial<SystemView> = {}): CameraView => ({
  scale: 'system',
  anchor,
  position: [0, 0, distance],
  target: [0, 0, 0],
  ...extra,
})
/** Mọi thiên thể Focus ở 1 AU. */
const key = (view: CameraView) => placeKey(placeOf(view, () => 1))
const [sx, sy, sz] = SUN_POSITION

const PLACES: Place[] = [
  { kind: 'galaxy' },
  { kind: 'galactic-center' },
  { kind: 'deep-sky' },
  { kind: 'solar-system' },
  ...BODY_PLACES.map((body): Place => ({ kind: 'body', body })),
  { kind: 'earth-ground' },
  ...EXO_SYSTEMS.map((s): Place => ({ kind: 'exoplanets', system: s.key, host: s.id })),
  { kind: 'studio' },
]

beforeEach(() => setLang('vi'))

describe('nơi đang xem', () => {
  it('thang thiên hà: toàn cảnh, lõi, gần Mặt Trời, gần sao khác', () => {
    expect(key(galaxy([0, 500, 700], [0, 0, 0]))).toBe('galaxy')
    expect(key(galaxy([0, 10, 20], [0, 0, 0]))).toBe('galactic-center')
    expect(key(galaxy([sx, sy, sz + 2], [sx, sy, sz]))).toBe('solar-system')
    expect(key(galaxy([100, 1, 300], [100, 1, 299]))).toBe('deep-sky')
  })

  it('bay tự do: điểm nhìn ngay trước mặt không bị coi là một ngôi sao', () => {
    expect(key(galaxy([100, 1, 300], [100, 1, 299], 'free'))).toBe('galaxy')
    expect(key(galaxy([sx, sy, sz + 2], [sx, sy, sz + 3], 'free'))).toBe('solar-system')
  })

  it('trong Hệ Mặt Trời: gần thiên thể nào thì theo thiên thể đó', () => {
    for (const body of BODY_PLACES) expect(key(system(body, 1))).toBe(body)
    expect(key(system('sun', 55))).toBe('solar-system')
    expect(key(system('saturn', 50))).toBe('solar-system')
  })

  it('vệ tinh khác Mặt Trăng theo hành tinh mẹ', () => {
    expect(key(system('titan', 1))).toBe('saturn')
    expect(key(system('europa', 1))).toBe('jupiter')
  })

  it('camera mặt đất, hệ xa, hệ tự tạo', () => {
    const surface = {} as SystemView['surface']
    expect(key(system('earth', 1, { surface }))).toBe('earth-ground')
    for (const s of EXO_SYSTEMS) expect(key(system(s.id, 1, { host: s.id }))).toBe(s.key)
    expect(key(system('cs-a', 1, { host: 'cs-a' }))).toBe('studio')
    expect(key(system('cs-a-p1', 1))).toBe('studio')
  })
})

describe('nội dung', () => {
  it('mỗi nơi có ít nhất 4 chủ đề, mã không trùng', () => {
    for (const place of PLACES) {
      const ids = topicsFor(place).map((t) => t.id)
      expect(ids.length, placeKey(place)).toBeGreaterThanOrEqual(4)
      expect(new Set(ids).size, placeKey(place)).toBe(ids.length)
    }
  })

  it('đủ hai thứ tiếng, ngắn gọn, có nguồn uy tín', () => {
    const trusted =
      /(^|\.)(nasa\.gov|esa\.int|eso\.org|noaa\.gov|copernicus\.eu|ipac\.caltech\.edu)$/
    for (const place of PLACES)
      for (const topic of topicsFor(place)) {
        const where = `${placeKey(place)}/${topic.id}`
        for (const text of [topic.q, topic.a]) {
          expect(text.vi.trim(), where).not.toBe('')
          expect(text.en.trim(), where).not.toBe('')
          expect(text.vi, where).not.toBe(text.en)
          expect(text.en, where).not.toMatch(/[ạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹđ]/i)
        }
        expect(Math.max(topic.a.vi.length, topic.a.en.length), where).toBeLessThanOrEqual(320)
        const sources = sourcesOf(topic)
        expect(sources.length, where).toBeGreaterThan(0)
        for (const s of sources) {
          const url = new URL(s?.url)
          expect(url.protocol, where).toBe('https:')
          expect(url.hostname, where).toMatch(trusted)
        }
      }
  })

  it('mọi hệ hành tinh xa có câu riêng đứng đầu; không có khoá hay nguồn thừa', () => {
    expect(Object.keys(data.systems).sort()).toEqual(EXO_SYSTEMS.map((s) => s.key).sort())
    for (const s of EXO_SYSTEMS)
      expect(topicsFor({ kind: 'exoplanets', system: s.key, host: s.id })[0].id).toBe('system')
    const used = new Set(PLACES.flatMap(topicsFor).flatMap((t) => t.sources))
    expect(Object.keys(data.sources).filter((id) => !used.has(id))).toEqual([])
  })

  it('theo ngôn ngữ đang chọn', () => {
    const [topic] = topicsFor({ kind: 'solar-system' })
    expect(question(topic)).toContain('bao nhiêu hành tinh')
    setLang('en')
    expect(question(topic)).toContain('How many planets')
    expect(answer(topic)).toContain('Eight')
  })
})

describe('trạng thái bảng', () => {
  it('đóng lúc đầu, nhường chỗ khi mở bảng khác', () => {
    const ui = useUiStore.getState()
    expect(ui.factsOpen).toBe(false)
    ui.setFactsOpen(true)
    ui.togglePanel('settings')
    expect(useUiStore.getState().factsOpen).toBe(false)
    ui.closePanel()
  })
})
