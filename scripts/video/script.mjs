// Đọc docs/video-script.md → [{ id, lines: [câu…] }].
import { readFileSync } from 'node:fs'

export function readScript() {
  const text = readFileSync(new URL('../../docs/video-script.md', import.meta.url), 'utf8')
  const segments = []
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('## ')) segments.push({ id: line.slice(3).trim(), lines: [] })
    else if (line.startsWith('> ')) segments.at(-1).lines.push(line.slice(2).trim())
  }
  return segments
}
