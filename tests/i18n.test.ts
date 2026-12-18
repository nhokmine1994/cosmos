// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { getLang, pick, setLang, t } from '@/i18n'
import { bilingualAliases, englishNumbers, factLabel, factValue, localizeEntry } from '@/i18n/data'
import { parseSettings } from '@/features/persistence/snapshot'
import { DEFAULT_SETTINGS } from '@/stores/useAppStore'
import { CATALOG } from '@/features/objects/catalog'
import { catalogSearchable, createSearchIndex } from '@/features/objects/search'

afterEach(() => setLang('vi'))

describe('i18n cơ bản', () => {
  it('t() và pick() theo ngôn ngữ hiện tại, đặt <html lang>', () => {
    expect(t('Tìm kiếm', 'Search')).toBe('Tìm kiếm')
    setLang('en')
    expect(getLang()).toBe('en')
    expect(t('Tìm kiếm', 'Search')).toBe('Search')
    expect(pick('a', undefined)).toBe('a')
    expect(document.documentElement.lang).toBe('en')
  })

  it('localizeEntry đổi name/description theo ngôn ngữ', () => {
    const e = localizeEntry({ id: 'x', name: 'Mặt Trời', description: 'Sao' }, { name: 'Sun' })
    expect(e.name).toBe('Mặt Trời')
    setLang('en')
    expect(e.name).toBe('Sun')
    expect(e.description).toBe('Sao') // không có bản dịch → giữ gốc
    expect(bilingualAliases(['Mặt Trời'], { name: 'Sun' })).toEqual(['Mặt Trời', 'Sun'])
  })

  it('englishNumbers chuyển dấu thập phân / nghìn', () => {
    expect(englishNumbers('26.700 năm ánh sáng')).toBe('26,700 năm ánh sáng')
    expect(englishNumbers('0,0553')).toBe('0.0553')
    expect(englishNumbers('1,99 triệu km')).toBe('1.99 triệu km')
    expect(englishNumbers('4.300.000')).toBe('4,300,000')
  })

  it('factLabel / factValue chỉ dịch khi tiếng Anh', () => {
    expect(factLabel('Khối lượng')).toBe('Khối lượng')
    setLang('en')
    expect(factLabel('Khối lượng')).toBe('Mass')
    expect(factValue('26.700 năm ánh sáng')).toBe('26,700 light-years')
    expect(factValue('10 giờ 42 phút')).toBe('10 h 42 min')
  })
})

describe('cài đặt ngôn ngữ và phím tắt', () => {
  it('parseSettings đọc language/keyBindings, bỏ giá trị sai', () => {
    const s = parseSettings(
      {
        ...DEFAULT_SETTINGS,
        language: 'en',
        keyBindings: { search: 'KeyK', 'bad key!': 'KeyJ', help: 'not valid code!' },
      },
      DEFAULT_SETTINGS,
    )
    expect(s.language).toBe('en')
    expect(s.keyBindings).toEqual({ search: 'KeyK' })
  })

  it('file cũ thiếu language → mặc định vi', () => {
    const old: Record<string, unknown> = { ...DEFAULT_SETTINGS }
    delete old.language
    delete old.keyBindings
    const s = parseSettings(old, DEFAULT_SETTINGS)
    expect(s.language).toBe('vi')
    expect(s.keyBindings).toEqual({})
  })

  it('ngôn ngữ lạ → lỗi', () => {
    expect(() => parseSettings({ ...DEFAULT_SETTINGS, language: 'fr' }, DEFAULT_SETTINGS)).toThrow()
  })
})

describe('tìm kiếm song ngữ', () => {
  it('tìm thấy theo tên tiếng Anh và tiếng Việt', () => {
    const search = createSearchIndex(CATALOG.map(catalogSearchable))
    expect(search('Orion Nebula (M42)')[0]?.item.id).toBe(search('Tinh vân Lạp Hộ')[0]?.item.id)
  })
})
