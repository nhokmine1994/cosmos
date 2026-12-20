import { LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Texture } from 'three'
import { resolveTextureUrl } from '@/features/solar-system/textures/textureLoader'
import type { StarRow } from './view/SkyView'

/** File tĩnh cùng gốc với app (tạo bằng scripts/fetch-bright-stars.mjs). */
export const BRIGHT_STARS_URL = `${import.meta.env.BASE_URL}data/bright-stars.json`

export async function loadBrightStars(): Promise<StarRow[]> {
  const r = await fetch(BRIGHT_STARS_URL)
  if (!r.ok) throw new Error(`bright-stars ${r.status}`)
  const data = (await r.json()) as { stars: StarRow[] }
  return data.stars.filter((s) => s.length >= 4 && s.every(Number.isFinite))
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

/** Ánh sáng dải Ngân Hà theo toạ độ thiên hà (tạo bằng scripts/fetch-milky-way.mjs). */
export async function loadMilkyWay(): Promise<Texture> {
  const t = new Texture(await loadImage(`${import.meta.env.BASE_URL}data/milky-way.png`))
  t.wrapS = RepeatWrapping
  t.minFilter = t.magFilter = LinearFilter
  t.generateMipmaps = false
  t.needsUpdate = true
  return t
}

/** Ảnh Mặt Trăng (kinh độ 0 ở giữa). Giữ nguyên giá trị sRGB: shader bầu trời tính theo màn hình. */
export async function loadMoonTexture(): Promise<Texture> {
  const t = new Texture(await loadImage(resolveTextureUrl('moon')!))
  t.wrapS = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

/** Cạnh vùng ảnh lấy màu trung bình (px). */
const SAMPLE_PX = 3
let earth: Promise<HTMLImageElement> | null = null

/** Màu Trái Đất (sRGB 0–1) tại một điểm, đọc từ ảnh có sẵn trong app; null khi không tải được. */
export async function groundColorAt(
  lat: number,
  lon: number,
): Promise<[number, number, number] | null> {
  try {
    const img = await (earth ??= loadImage(resolveTextureUrl('earth')!))
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const { naturalWidth: w, naturalHeight: h } = img
    const clamp = (v: number, max: number) =>
      Math.min(max - SAMPLE_PX, Math.max(0, v - SAMPLE_PX / 2))
    const x = clamp(((((lon + 180) % 360) + 360) % 360) * (w / 360), w)
    const y = clamp((90 - lat) * (h / 180), h)
    ctx.drawImage(img, x, y, SAMPLE_PX, SAMPLE_PX, 0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return [r / 255, g / 255, b / 255]
  } catch {
    earth = null
    return null
  }
}
