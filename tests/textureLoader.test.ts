import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ClampToEdgeWrapping,
  DataTexture,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import type { WebGLRenderer } from 'three'
import { createTextureService } from '@/features/solar-system/textures/textureLoader'

function mockRenderer() {
  const initTexture = vi.fn()
  const gl = {
    capabilities: { getMaxAnisotropy: () => 8 },
    initTexture,
  } as unknown as WebGLRenderer
  return { gl, initTexture }
}

describe('createTextureService', () => {
  const origImage = globalThis.Image
  const origWorker = globalThis.Worker

  afterEach(() => {
    globalThis.Image = origImage
    globalThis.Worker = origWorker
    vi.restoreAllMocks()
  })

  it('tải ảnh thành công: không khởi tạo Web Worker, cấu hình anisotropy & wrap đúng', async () => {
    const workerCtor = vi.fn()
    globalThis.Worker = workerCtor as unknown as typeof Worker
    const images: FakeImage[] = []
    class FakeImage {
      decoding = ''
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      private _src = ''
      get src() {
        return this._src
      }
      set src(v: string) {
        this._src = v
        images.push(this)
      }
      decode() {
        return Promise.resolve()
      }
    }
    globalThis.Image = FakeImage as unknown as typeof Image

    const { gl, initTexture } = mockRenderer()
    const ready = vi.fn()
    const svc = createTextureService(gl, ready)

    svc.request('earth')
    svc.request('earth') // trùng lặp → bỏ qua
    svc.request('saturn-rings')
    svc.request('earth-clouds')
    expect(images.map((i) => i.src)).toEqual([
      '/textures/earth.webp',
      '/textures/saturn-rings.webp',
      '/textures/earth-clouds.webp',
    ])

    for (const img of images) img.onload?.()
    await Promise.resolve()

    expect(workerCtor).not.toHaveBeenCalled()
    expect(initTexture).toHaveBeenCalledTimes(3)
    expect(ready).toHaveBeenCalledTimes(3)

    const earthTex = ready.mock.calls[0][1]
    expect(earthTex.colorSpace).toBe(SRGBColorSpace)
    expect(earthTex.wrapS).toBe(RepeatWrapping)
    expect(earthTex.wrapT).toBe(ClampToEdgeWrapping)
    expect(earthTex.anisotropy).toBe(4)

    const ringTex = ready.mock.calls[1][1]
    expect(ringTex.wrapS).toBe(ClampToEdgeWrapping)

    const cloudTex = ready.mock.calls[2][1]
    expect(cloudTex.colorSpace).toBe(NoColorSpace)

    svc.dispose()
  })

  it('tải ảnh lỗi: rơi về Web Worker thủ tục cho hành tinh, bỏ qua lớp phụ đêm/mây', () => {
    const posted: unknown[] = []
    const terminate = vi.fn()
    const workers: FakeWorker[] = []
    class FakeWorker {
      onmessage: ((e: MessageEvent) => void) | null = null
      postMessage = (m: unknown) => posted.push(m)
      terminate = terminate
      constructor() {
        workers.push(this)
      }
    }
    const workerCtor = vi.fn(FakeWorker)
    globalThis.Worker = workerCtor as unknown as typeof Worker

    const images: FakeImage[] = []
    class FakeImage {
      decoding = ''
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_v: string) {
        images.push(this)
      }
    }
    globalThis.Image = FakeImage as unknown as typeof Image

    const { gl } = mockRenderer()
    const ready = vi.fn()
    const svc = createTextureService(gl, ready)

    // Lớp phụ lỗi → không khởi tạo Worker.
    svc.request('earth-night')
    svc.request('earth-clouds')
    images[0].onerror?.()
    images[1].onerror?.()
    expect(workerCtor).not.toHaveBeenCalled()

    // Hành tinh lỗi → khởi tạo Worker sinh thủ tục.
    svc.request('mars')
    images[2].onerror?.()
    expect(workerCtor).toHaveBeenCalledTimes(1)
    expect(posted).toEqual([{ key: 'mars', width: 1024, height: 512 }])

    // Giả lập Worker trả buffer.
    const data = new Uint8ClampedArray(4 * 2 * 4).fill(200)
    workers[0].onmessage?.({ data: { key: 'mars', width: 4, height: 2, data } } as MessageEvent)
    expect(ready).toHaveBeenCalledTimes(1)
    expect(ready.mock.calls[0][0]).toBe('mars')
    expect(ready.mock.calls[0][1]).toBeInstanceOf(DataTexture)

    // Khoá Creation Studio đi thẳng tới Worker, không tạo Image.
    svc.request('custom-rocky')
    expect(images).toHaveLength(3)
    expect(posted).toHaveLength(2)
    expect(posted[1]).toEqual({ key: 'custom-rocky', width: 1024, height: 512 })

    svc.dispose()
    expect(terminate).toHaveBeenCalledTimes(1)
  })
})
