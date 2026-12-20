// Tạo giọng đọc từng câu và mốc thời gian.
// node scripts/video/voice.mjs <thư mục làm việc> <ffmpeg.exe> [giọng] [--lang=vi]
// Tiếng Anh: giọng Windows Mark | Zira | David. Tiếng Việt: edge-tts (pip install edge-tts, cần
// mạng), vi-VN-HoaiMyNeural | vi-VN-NamMinhNeural.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readArgs, readScript } from './script.mjs'

const { lang, args } = readArgs()
const [dir, ffmpeg, voice = lang === 'vi' ? 'vi-VN-HoaiMyNeural' : 'Mark'] = args
/** Chỉ để đọc đúng; phụ đề giữ nguyên câu gốc. */
const SPOKEN = {
  en: [['COSMOS', 'Cosmos']],
  vi: [
    ['COSMOS', 'Cosmos'],
    ['W và S', 'vê kép và ét'],
    ['A và D', 'a và đê'],
    ['Nhấn H', 'Nhấn hát'],
    ['TRAPPIST-1', 'Tráp-pít một'],
    ['Sydney', 'Xít-ni'],
  ],
}
const spoken = (text) => SPOKEN[lang].reduce((s, [from, to]) => s.replaceAll(from, to), text)
const raw = join(dir, 'voice-raw')
const out = join(dir, 'voice')
for (const d of [raw, out]) mkdirSync(d, { recursive: true })

const segments = readScript(lang)
const jobs = segments.flatMap((s) =>
  s.lines.map((text, i) => ({ id: s.id, text, name: `${s.id}-${i}.wav` })),
)
const listFile = join(dir, 'lines.json')
writeFileSync(
  listFile,
  JSON.stringify(
    jobs.map((j) => ({
      file: join(raw, j.name),
      text: spoken(j.text),
    })),
  ),
)
const tool = (name) => fileURLToPath(new URL(name, import.meta.url))
const [command, commandArgs] =
  lang === 'vi'
    ? ['python', [tool('./tts_edge.py'), listFile, voice]]
    : [
        'powershell.exe',
        [
          ...['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', tool('./tts.ps1')],
          ...['-Lines', listFile, '-Voice', voice],
        ],
      ]
console.log(execFileSync(command, commandArgs, { encoding: 'utf8' }).trim())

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
