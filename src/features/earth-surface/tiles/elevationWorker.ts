import { decodeTerrarium } from './terrarium'

/** Giải mã PNG độ cao ngoài luồng chính (mỗi ô 256² điểm, vài ms). */
self.onmessage = async (e: MessageEvent<{ id: number; blob: Blob }>) => {
  const { id, blob } = e.data
  try {
    // Không cho trình duyệt đổi màu: từng bit đều là độ cao.
    const bitmap = await createImageBitmap(blob, {
      colorSpaceConversion: 'none',
      premultiplyAlpha: 'none',
    })
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
    const heights = decodeTerrarium(ctx.getImageData(0, 0, canvas.width, canvas.height).data)
    self.postMessage({ id, heights }, { transfer: [heights.buffer] })
  } catch (err) {
    self.postMessage({ id, error: String(err) })
  }
}
