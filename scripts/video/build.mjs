// Ghép hình + giọng đọc + phụ đề thành MP4.
// node scripts/video/build.mjs <thư mục làm việc> <thư mục xuất> <ffmpeg.exe> [--lang=vi]
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readArgs, readScript } from './script.mjs'

const { lang, args } = readArgs()
const [dir, out, ffmpeg] = args
const FPS = 60
const voice = JSON.parse(readFileSync(join(dir, 'voice.json'), 'utf8'))
const clips = JSON.parse(readFileSync(join(dir, 'clips.json'), 'utf8'))
/** Đoạn có giao diện ở đáy hoặc giữa màn hình: đặt phụ đề ở trên. */
const TOP = new Set(['splash', 'tour'])

const lines = []
let total = 0
const order = readScript(lang).map((s) => s.id)
for (const id of order) {
  const clip = clips[id]
  for (const { line, frame } of clip.marks) {
    const v = voice[id][line]
    const start = total + frame / FPS
    lines.push({ ...v, start, end: start + v.seconds, top: TOP.has(id) })
  }
  total += clip.frames / FPS
}
// Giữ chữ thêm một chút sau khi đọc xong, không lấn sang câu sau.
lines.forEach((l, i) => {
  l.show = Math.min(l.end + 0.5, lines[i + 1] ? lines[i + 1].start - 0.05 : total)
})

const stamp = (t, sep) => {
  const ms = Math.round(t * 1000)
  const p = (n, w = 2) => String(n).padStart(w, '0')
  const hms = `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}`
  return hms + sep + (sep === ',' ? p(ms % 1000, 3) : p(Math.floor((ms % 1000) / 10)))
}
/** Câu dài: hai dòng gần bằng nhau. */
const wrap = (text, nl) => {
  if (text.length <= 52) return text
  let at = -1
  for (let i = 0; i < text.length; i++)
    if (text[i] === ' ' && Math.abs(i - text.length / 2) < Math.abs(at - text.length / 2)) at = i
  return text.slice(0, at) + nl + text.slice(at + 1)
}
writeFileSync(
  join(out, `cosmos-guide-${lang}.srt`),
  lines
    .map(
      (l, i) =>
        `${i + 1}\n${stamp(l.start, ',')} --> ${stamp(l.show, ',')}\n${wrap(l.text, '\n')}\n`,
    )
    .join('\n'),
)
writeFileSync(
  join(dir, 'subs.ass'),
  `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Segoe UI Semibold,42,&H00FFFFFF,&H00FFFFFF,&H60000000,&H60000000,0,0,0,0,100,100,0,0,3,10,0,2,200,200,150,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${lines
  .map(
    (l) =>
      `Dialogue: 0,${stamp(l.start, '.').slice(1)},${stamp(l.show, '.').slice(1)},Sub,,0,0,${l.top ? 70 : 0},,${l.top ? '{\\an8}' : ''}${wrap(l.text, '\\N')}`,
  )
  .join('\n')}
`,
)
writeFileSync(join(dir, 'concat.txt'), order.map((id) => `file 'clips/${id}.mp4'`).join('\n'))

// Giọng đọc: đặt từng câu đúng mốc trên một dải im lặng (PCM 48 kHz mono).
const track = Buffer.alloc(Math.round(total * 48000) * 2)
for (const l of lines) {
  const wav = readFileSync(l.file)
  wav.copy(track, Math.round(l.start * 48000) * 2, wav.indexOf('data') + 8)
}
writeFileSync(join(dir, 'voice.pcm'), track)

const target = join(out, `cosmos-guide-${lang}.mp4`)
execFileSync(
  ffmpeg,
  [
    ...['-y', '-v', 'error', '-f', 'concat', '-i', 'concat.txt'],
    ...['-f', 's16le', '-ar', '48000', '-ac', '1', '-i', 'voice.pcm'],
    ...['-vf', `ass=subs.ass,fade=t=in:d=0.6,fade=t=out:st=${(total - 0.8).toFixed(2)}:d=0.8`],
    ...['-af', 'highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000'],
    ...['-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p'],
    ...['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'],
    ...['-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-movflags', '+faststart'],
    ...['-metadata:s:a:0', `language=${lang === 'vi' ? 'vie' : 'eng'}`],
    ...['-metadata', 'title=COSMOS guide', target],
  ],
  { cwd: dir, stdio: 'inherit' },
)
console.log(`${target}: ${total.toFixed(1)} s, ${lines.length} câu`)
