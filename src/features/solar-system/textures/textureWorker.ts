/// <reference lib="webworker" />
import { generatePlanetTexture, generateRingTexture, type TextureRequest } from './planetTextures'

/** Sinh texture ngoài luồng chính (vài trăm ms mỗi texture 2K) rồi chuyển buffer về. */
self.onmessage = (e: MessageEvent<TextureRequest>) => {
  const req = e.data
  const data =
    req.key === 'saturn-rings' ? generateRingTexture(req.width) : generatePlanetTexture(req)
  ;(self as unknown as Worker).postMessage({ ...req, data }, [data.buffer])
}
