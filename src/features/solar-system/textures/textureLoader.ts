import {
  ClampToEdgeWrapping,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  type WebGLRenderer,
} from 'three'
import type { TextureRequest } from './planetTextures'

/**
 * Ảnh thật (WebP ≤ 2K) trong `public/textures/`. Các khoá ngoài bảng này (vd. `custom-*` của
 * Creation Studio) sinh trực tiếp bằng Web Worker thủ tục.
 */
export const IMAGE_TEXTURE_FILES: Readonly<Record<string, string>> = {
  mercury: 'mercury.webp',
  venus: 'venus.webp',
  earth: 'earth.webp',
  'earth-night': 'earth-night.webp',
  'earth-clouds': 'earth-clouds.webp',
  mars: 'mars.webp',
  jupiter: 'jupiter.webp',
  saturn: 'saturn.webp',
  'saturn-rings': 'saturn-rings.webp',
  uranus: 'uranus.webp',
  neptune: 'neptune.webp',
  moon: 'moon.webp',
}

/** Các lớp bổ sung không có bản sinh thủ tục: nếu tải lỗi thì giữ texture tạm 1×1 đen. */
const OPTIONAL_IMAGE_KEYS = new Set(['earth-night', 'earth-clouds'])

/** Kích thước texture thủ tục (dự phòng khi ảnh lỗi và hành tinh tự tạo). */
const SIZES: Record<string, [number, number]> = {
  earth: [2048, 1024],
  jupiter: [2048, 1024],
  'saturn-rings': [1024, 1],
  'custom-rings': [1024, 1],
}
const DEFAULT_SIZE: [number, number] = [1024, 512]

/** Trả về URL ảnh thật theo `BASE_URL` của Vite (hỗ trợ `/` lẫn `/cosmos/dev/`), hoặc `null` nếu là khoá thủ tục. */
export function resolveTextureUrl(key: string, baseUrl = import.meta.env.BASE_URL): string | null {
  if (!Object.hasOwn(IMAGE_TEXTURE_FILES, key)) return null
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  return `${base}textures/${IMAGE_TEXTURE_FILES[key]}`
}

/** Khoá có sinh texture thủ tục (Creation Studio) thay vì tải ảnh thật hay không. */
export function isProceduralTextureKey(key: string): boolean {
  return !Object.hasOwn(IMAGE_TEXTURE_FILES, key)
}

/** Khoá vành đai (1D theo bán kính, không lặp ngang). */
export function isRingTextureKey(key: string): boolean {
  return key === 'saturn-rings' || key === 'custom-rings'
}

const _color = new Color()
const _rgb = { r: 0, g: 0, b: 0 }

/** Texture 1×1 tạm theo màu hex sRGB — vật liệu có `map` ngay từ đầu nên đổi texture không biên dịch lại shader. */
export function colorPlaceholderTexture(hex = '#808080', alpha = 255): DataTexture {
  _color.set(hex).getRGB(_rgb, SRGBColorSpace)
  const r = Math.round(Math.min(1, Math.max(0, _rgb.r)) * 255)
  const g = Math.round(Math.min(1, Math.max(0, _rgb.g)) * 255)
  const b = Math.round(Math.min(1, Math.max(0, _rgb.b)) * 255)
  const t = new DataTexture(new Uint8Array([r, g, b, alpha]), 1, 1)
  t.colorSpace = SRGBColorSpace
  t.needsUpdate = true
  return t
}

/** Texture 1×1 tạm màu trung tính (dùng chung mặc định). */
export function placeholderTexture(): DataTexture {
  return colorPlaceholderTexture('#808080')
}

/** Texture 1×1 đen (lớp đêm / mây Trái Đất trước khi tải xong hoặc khi tải lỗi). */
export function blackPlaceholderTexture(): DataTexture {
  const t = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  t.colorSpace = NoColorSpace
  t.needsUpdate = true
  return t
}

function configureTexture(t: Texture, key: string, maxAnisotropy: number) {
  // Lớp mây dùng làm mặt nạ độ đục tuyến tính (giữ mây mỏng); các texture màu dùng sRGB.
  t.colorSpace = key === 'earth-clouds' ? NoColorSpace : SRGBColorSpace
  const ring = isRingTextureKey(key)
  t.wrapS = ring ? ClampToEdgeWrapping : RepeatWrapping
  t.wrapT = ClampToEdgeWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = Math.min(4, maxAnisotropy)
  t.needsUpdate = true
}

export interface TextureService {
  request: (key: string) => void
  dispose: () => void
}

/**
 * Dịch vụ tải texture lười cho cảnh hệ sao:
 * - Khoá trong `IMAGE_TEXTURE_FILES`: tải ảnh WebP từ `public/textures/`, giải mã bất đồng bộ,
 *   tải lên GPU ngay (`initTexture`). Nếu tải lỗi (và không phải lớp bổ sung), tự động rơi về
 *   sinh texture thủ tục trong Web Worker mà không ném ngoại lệ.
 * - Khoá thủ tục (`custom-*` của Creation Studio): sinh trực tiếp trong Web Worker.
 * - Web Worker chỉ được khởi tạo khi thật sự có yêu cầu thủ tục hoặc dự phòng.
 * - Mỗi khoá chỉ yêu cầu một lần.
 */
export function createTextureService(
  gl: WebGLRenderer,
  onReady: (key: string, texture: Texture) => void,
): TextureService {
  let worker: Worker | null = null
  const requested = new Set<string>()
  let cancelled = false
  const maxAniso = gl.capabilities.getMaxAnisotropy()

  const requestProcedural = (key: string) => {
    if (cancelled) return
    if (!worker) {
      worker = new Worker(new URL('./textureWorker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (e: MessageEvent<TextureRequest & { data: Uint8ClampedArray }>) => {
        if (cancelled) return
        const { key: k, width, height, data } = e.data
        const t = new DataTexture(data, width, height)
        configureTexture(t, k, maxAniso)
        gl.initTexture(t)
        onReady(k, t)
      }
    }
    const [width, height] = SIZES[key] ?? DEFAULT_SIZE
    worker.postMessage({ key, width, height } satisfies TextureRequest)
  }

  const loadImage = (key: string, url: string) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (cancelled) return
      const upload = () => {
        if (cancelled) return
        // `Texture` từ HTMLImageElement có `flipY = true` mặc định → hàng đầu ảnh = cực Bắc (v = 1).
        const t = new Texture(img)
        configureTexture(t, key, maxAniso)
        gl.initTexture(t)
        onReady(key, t)
      }
      if (typeof img.decode === 'function') img.decode().then(upload, upload)
      else upload()
    }
    img.onerror = () => {
      if (cancelled || OPTIONAL_IMAGE_KEYS.has(key)) return
      requestProcedural(key)
    }
    img.src = url
  }

  return {
    request(key: string) {
      if (cancelled || requested.has(key)) return
      requested.add(key)
      const url = resolveTextureUrl(key)
      if (url) loadImage(key, url)
      else requestProcedural(key)
    },
    dispose() {
      cancelled = true
      if (worker) {
        worker.terminate()
        worker = null
      }
    },
  }
}
