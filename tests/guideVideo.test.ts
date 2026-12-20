import { readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GUIDE_POSTER, GUIDE_VIDEOS } from '@/components/video/guideVideos'
import { LANGS } from '@/i18n'

describe('guide videos', () => {
  it.each(LANGS)('%s: shipped, under 25 MB, size label correct, starts playing early', (lang) => {
    const { file, megabytes } = GUIDE_VIDEOS[lang]
    const { size } = statSync(`public/${file}`)
    expect(size).toBeLessThan(25e6)
    expect(Math.round(size / 1e6)).toBe(megabytes)
    // faststart: mục lục (moov) đứng trước dữ liệu hình (mdat).
    const head = readFileSync(`public/${file}`).subarray(0, 1_000_000).toString('latin1')
    expect(head.indexOf('moov')).toBeGreaterThan(0)
    expect(head.indexOf('moov')).toBeLessThan(head.indexOf('mdat'))
  })

  it('has a light poster', () => {
    expect(statSync(`public/${GUIDE_POSTER}`).size).toBeLessThan(150_000)
  })
})
