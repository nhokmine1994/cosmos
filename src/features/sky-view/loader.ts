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
