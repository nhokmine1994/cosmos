// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_PHOTO_PIXELS, photoPixelRatio } from '@/engine/capture/photoSize'
import { currentPhotoSource, registerPhotoSource } from '@/engine/capture/photoSource'
import { photoFileName, savePhoto } from '@/features/photo/save'

describe('photo size', () => {
  const base = { width: 1920, height: 1080, dpr: 1, maxSide: 16384, double: true }
  it('doubles the screen resolution when the machine can take it', () => {
    expect(photoPixelRatio(base)).toBe(2)
    expect(photoPixelRatio({ ...base, double: false })).toBe(1)
  })
  it('keeps the real screen resolution, above the cap used for live rendering', () => {
    expect(photoPixelRatio({ ...base, width: 390, height: 844, dpr: 3, double: false })).toBe(3)
  })
  it('never exceeds the GPU or the pixel limit', () => {
    expect(photoPixelRatio({ ...base, dpr: 2 })).toBe(2) // 8K would be too much
    expect(photoPixelRatio({ ...base, maxSide: 3000 })).toBe(1)
    expect(photoPixelRatio({ ...base, maxSide: 960 })).toBe(0.5)
    const r = photoPixelRatio({ ...base, width: 5120, height: 2880, dpr: 2 })
    expect(5120 * 2880 * r * r).toBeLessThanOrEqual(MAX_PHOTO_PIXELS + 1)
  })
})

describe('photo source', () => {
  it('the last registered source wins, then gives way again', () => {
    const scene = registerPhotoSource(() => 'scene' as never)
    const scenePhoto = currentPhotoSource()
    const sandbox = registerPhotoSource(() => 'sandbox' as never)
    expect(currentPhotoSource()!(() => '')).toBe('sandbox')
    sandbox()
    expect(currentPhotoSource()).toBe(scenePhoto)
    scene()
    expect(currentPhotoSource()).toBeNull()
  })
})

describe('saving', () => {
  const file = new File(['x'], 'cosmos-20261220-090507.png', { type: 'image/png' })
  const clicked: string[] = []
  const setup = (share?: () => Promise<void>) => {
    clicked.length = 0
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }),
    )
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this.download)
    })
    Object.assign(navigator, { share, canShare: share ? () => true : undefined })
  }
  afterEach(() => vi.restoreAllMocks())

  it('names the file by local date and time', () => {
    expect(photoFileName(new Date(2026, 11, 20, 9, 5, 7))).toBe(file.name)
  })
  it('computer: downloads even when sharing exists', async () => {
    const share = vi.fn(() => Promise.resolve())
    setup(share)
    expect(await savePhoto(file, false)).toBe('downloaded')
    expect(share).not.toHaveBeenCalled()
    expect(clicked).toEqual([file.name])
  })
  it('phone: shares; closing the sheet does not download', async () => {
    setup(() => Promise.resolve())
    expect(await savePhoto(file, true)).toBe('shared')
    setup(() => Promise.reject(Object.assign(new Error(), { name: 'AbortError' })))
    expect(await savePhoto(file, true)).toBe('cancelled')
    expect(clicked).toEqual([])
  })
  it('phone: downloads when sharing is missing or refused', async () => {
    setup()
    expect(await savePhoto(file, true)).toBe('downloaded')
    setup(() => Promise.reject(Object.assign(new Error(), { name: 'NotAllowedError' })))
    expect(await savePhoto(file, true)).toBe('downloaded')
    expect(clicked).toEqual([file.name])
  })
})
