/// <reference lib="webworker" />
import { generatePlanetTexture, generateRingTexture, type TextureRequest } from './planetTextures'

/** Sinh texture ngoài luồng chính (dự phòng khi ảnh thật lỗi hoặc cho hành tinh tự tạo). */
self.onmessage = (e: MessageEvent<TextureRequest>) => {
  const req = e.data
  const data =
    req.key === 'saturn-rings' || req.key === 'custom-rings'
      ? generateRingTexture(req.width)
      : generatePlanetTexture(req)
  ;(self as unknown as Worker).postMessage({ ...req, data }, [data.buffer])
}
