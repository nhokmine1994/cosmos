// Đọc docs/video-script.md (tiếng Anh) hoặc docs/video-script.vi.md → [{ id, lines: [câu…] }].
import { readFileSync } from 'node:fs'

/** Tách `--lang=vi` (mặc định en) khỏi tham số dòng lệnh. */
export function readArgs() {
  const args = process.argv.slice(2)
  const flag = args.find((a) => a.startsWith('--lang='))
  const lang = flag ? flag.slice(7) : 'en'
  if (lang !== 'en' && lang !== 'vi') throw new Error(`--lang phải là en hoặc vi: ${lang}`)
  return { lang, args: args.filter((a) => a !== flag) }
}

export function readScript(lang = 'en') {
  const name = lang === 'vi' ? 'video-script.vi.md' : 'video-script.md'
  const text = readFileSync(new URL(`../../docs/${name}`, import.meta.url), 'utf8')
  const segments = []
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('## ')) segments.push({ id: line.slice(3).trim(), lines: [] })
    else if (line.startsWith('> ')) segments.at(-1).lines.push(line.slice(2).trim())
  }
  return segments
}
