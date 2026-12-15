import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat } from 'three'
import { generateCloudAtlas } from '../generation/cloudTexture'

let shared: DataTexture | null = null

/** Atlas mây dùng chung cho bụi và tinh vân (sinh một lần, ~64 KB). */
export function getCloudAtlas(): DataTexture {
  if (shared) return shared
  const { size, data } = generateCloudAtlas()
  const tex = new DataTexture(data, size, size, RedFormat)
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  shared = tex
  return tex
}
