import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  type WebGLRenderer,
} from 'three'
import type { TextureRequest } from './planetTextures'

/** Kích thước texture: Trái Đất, Sao Mộc 2K; còn lại 1K (đủ ở mọi khoảng cách nhìn). */
const SIZES: Record<string, [number, number]> = {
  earth: [2048, 1024],
  jupiter: [2048, 1024],
  'saturn-rings': [1024, 1],
}
const DEFAULT_SIZE: [number, number] = [1024, 512]

/** Texture 1×1 tạm (màu trung tính) — vật liệu có `map` ngay từ đầu nên đổi texture không biên dịch lại shader. */
export function placeholderTexture(): DataTexture {
  const t = new DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1)
  t.colorSpace = SRGBColorSpace
  t.needsUpdate = true
  return t
}

/**
 * Sinh texture trong một Worker dùng suốt vòng đời app: tạo DataTexture có mipmap, tải lên GPU ngay
 * (`initTexture`) để lần đầu thấy không giật, rồi gọi `onReady(key, texture)`. Mỗi khoá sinh một lần
 * (texture bề mặt hành tinh tự tạo chỉ sinh khi được dùng).
 */
export function createTextureService(
  gl: WebGLRenderer,
  onReady: (key: string, texture: DataTexture) => void,
) {
  const worker = new Worker(new URL('./textureWorker.ts', import.meta.url), { type: 'module' })
  const requested = new Set<string>()
  let cancelled = false
  worker.onmessage = (e: MessageEvent<TextureRequest & { data: Uint8ClampedArray }>) => {
    if (cancelled) return
    const { key, width, height, data } = e.data
    const t = new DataTexture(data, width, height)
    t.colorSpace = SRGBColorSpace
    t.wrapS = RepeatWrapping
    t.magFilter = LinearFilter
    t.minFilter = LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy())
    t.needsUpdate = true
    gl.initTexture(t)
    onReady(key, t)
  }
  return {
    request(key: string) {
      if (cancelled || requested.has(key)) return
      requested.add(key)
      const [width, height] = SIZES[key] ?? DEFAULT_SIZE
      worker.postMessage({ key, width, height } satisfies TextureRequest)
    },
    dispose() {
      cancelled = true
      worker.terminate()
    },
  }
}
