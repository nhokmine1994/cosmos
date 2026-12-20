const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif'

/** Ngắt dòng theo bề rộng thật của chữ. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

/**
 * Chép hình ra một canvas riêng và ghi chữ: "COSMOS" mờ ở góc phải dưới; `credit` (nguồn ảnh vệ
 * tinh, bắt buộc theo giấy phép) nhỏ ở góc trái dưới.
 */
export function composePhoto(source: HTMLCanvasElement, credit: string | null): HTMLCanvasElement {
  const { width, height } = source
  const out = document.createElement('canvas')
  out.width = width
  out.height = height
  const ctx = out.getContext('2d')
  if (!ctx) throw new Error('2D canvas unavailable')
  // Nền đen như nền trang: chỗ cảnh trong suốt một phần không thành lỗ trong PNG.
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(source, 0, 0)

  const unit = Math.min(width, height)
  const margin = unit * 0.025
  const mark = Math.max(10, unit * 0.018)
  ctx.textBaseline = 'alphabetic'
  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = mark * 0.3

  ctx.font = `600 ${mark}px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.45)'
  ctx.textAlign = 'left'
  // Giãn chữ bằng tay: `letterSpacing` của canvas chưa có ở Safari cũ.
  const gap = mark * 0.32
  const letters = [...'COSMOS'].map((c) => ({ c, w: ctx.measureText(c).width }))
  const markWidth = letters.reduce((sum, l) => sum + l.w + gap, -gap)
  let x = width - margin - markWidth
  for (const { c, w } of letters) {
    ctx.fillText(c, x, height - margin)
    x += w + gap
  }

  if (credit) {
    const small = Math.max(9, unit * 0.0115)
    ctx.font = `400 ${small}px ${FONT}`
    ctx.fillStyle = 'rgba(255,255,255,0.8)'
    // Phải đọc được cả trên nền tuyết trắng.
    ctx.shadowColor = 'rgba(0,0,0,0.95)'
    ctx.shadowBlur = small * 0.6
    const lines = wrap(ctx, credit, width - margin * 4 - markWidth)
    for (let pass = 0; pass < 2; pass++) {
      lines.forEach((line, i) =>
        ctx.fillText(line, margin, height - margin - (lines.length - 1 - i) * small * 1.35),
      )
    }
  }
  return out
}

export function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))), 'image/png'),
  )
}
