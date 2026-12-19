// Tạo giọng đọc từng câu và mốc thời gian.
// node scripts/video/voice.mjs <thư mục làm việc> <ffmpeg.exe> [Mark|Zira|David]
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readScript } from './script.mjs'

const [, , dir, ffmpeg, voice = 'Mark'] = process.argv
const raw = join(dir, 'voice-raw')
const out = join(dir, 'voice')
for (const d of [raw, out]) mkdirSync(d, { recursive: true })

const segments = readScript()
const jobs = segments.flatMap((s) =>
  s.lines.map((text, i) => ({ id: s.id, text, name: `${s.id}-${i}.wav` })),
)
const listFile = join(dir, 'lines.json')
writeFileSync(
  listFile,
  JSON.stringify(
    jobs.map((j) => ({
      file: join(raw, j.name),
      // Chỉ để đọc đúng; phụ đề giữ nguyên câu gốc.
      text: j.text.replaceAll('COSMOS', 'Cosmos'),
    })),
  ),
)
const ps1 = fileURLToPath(new URL('./tts.ps1', import.meta.url))
console.log(
  execFileSync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, '-Lines', listFile, '-Voice', voice],
    { encoding: 'utf8' },
  ).trim(),
)

// Cắt im lặng hai đầu câu, đổi sang 48 kHz.
const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03'
const times = {}
for (const j of jobs) {
  const file = join(out, j.name)
  execFileSync(ffmpeg, [
    ...['-y', '-v', 'error', '-i', join(raw, j.name)],
    ...['-af', `${trim},areverse,${trim},areverse,aresample=48000`],
    ...['-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', file],
  ])
  const wav = readFileSync(file)
  const seconds = (wav.length - wav.indexOf('data') - 8) / 2 / 48000
  ;(times[j.id] ??= []).push({ text: j.text, file, seconds })
}
writeFileSync(join(dir, 'voice.json'), JSON.stringify(times, null, 2))
let total = 0
for (const [id, lines] of Object.entries(times)) {
  const s = lines.reduce((a, l) => a + l.seconds, 0)
  total += s
  console.log(id.padEnd(14), s.toFixed(1), lines.map((l) => l.seconds.toFixed(1)).join(' '))
}
console.log('speech', total.toFixed(1), 's')
