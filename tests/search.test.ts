import { describe, expect, it } from 'vitest'
import { CATALOG } from '@/features/objects/catalog'
import {
  catalogSearchable,
  createSearchIndex,
  normalizeText,
  popularObjects,
} from '@/features/objects/search'

const search = createSearchIndex(CATALOG.map(catalogSearchable))
const ids = (q: string) => search(q).map((r) => r.item.id)

describe('search', () => {
  it('normalizes Vietnamese diacritics and đ', () => {
    expect(normalizeText('Tinh vân Đầu Ngựa')).toBe('tinh van dau ngua')
    expect(normalizeText('  Sagittarius   A* ')).toBe('sagittarius a*')
  })

  it('finds the Sun by English alias and Vietnamese name, first', () => {
    expect(ids('Sun')[0]).toBe('sun')
    expect(ids('mat troi')[0]).toBe('sun')
    expect(ids('Mặt Trời')[0]).toBe('sun')
  })

  it('finds objects by type / kind keyword', () => {
    const nebulae = ids('tinh vân')
    expect(nebulae.length).toBeGreaterThan(5)
    expect(nebulae.every((id) => CATALOG.find((o) => o.id === id)?.kind === 'nebula')).toBe(true)
    const holes = ids('black hole')
    expect(holes).toContain('sagittarius-a-star')
    expect(holes).toContain('cygnus-x-1')
  })

  it('tolerates a small typo', () => {
    expect(ids('Betelgeuze')[0]).toBe('betelgeuse')
    expect(ids('sirus')[0]).toBe('sirius')
  })

  it('returns nothing for an empty or unrelated query', () => {
    expect(search('   ')).toEqual([])
    expect(search('xyzzyq')).toEqual([])
  })

  it('popular suggestions are sorted by prominence', () => {
    const p = popularObjects(CATALOG, 3)
    expect(p).toHaveLength(3)
    expect(p[0].prominence).toBeGreaterThanOrEqual(p[2].prominence)
  })
})
