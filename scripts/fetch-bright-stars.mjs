#!/usr/bin/env node
/**
 * Tạo dữ liệu tĩnh "sao nhìn thấy bằng mắt thường" từ danh mục Hipparcos (ESA 1997, bảng
 * `public.hipparcos` trên máy chủ Gaia Archive). Chạy tay khi cần (app KHÔNG gọi mạng lúc chạy):
 *
 *   node scripts/fetch-bright-stars.mjs
 *
 * Ghi:
 *   public/data/bright-stars.json — [xích kinh, xích vĩ, cấp sao V, màu B−V], sáng trước
 *   src/data/bright-star-names.json — sao có tên để gắn nhãn
 *
 * Toạ độ ICRS, đã cộng chuyển động riêng từ 1991,25 tới 2025.
 */
import { writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TAP = 'https://gea.esac.esa.int/tap-server/tap/sync'
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const YEARS = 2025 - 1991.25

export const QUERY = `SELECT hip, ra, de, vmag, b_v, pmra, pmde
FROM public.hipparcos
WHERE vmag <= 6.5 AND ra IS NOT NULL AND de IS NOT NULL`

/** [HIP, cấp sao V kỳ vọng (kiểm tra ±0,3), tên Việt, tên Anh]. */
const NAMED = [
  [32349, -1.44, 'Thiên Lang (Sirius)', 'Sirius'],
  [30438, -0.62, 'Canopus', 'Canopus'],
  [69673, -0.05, 'Arcturus', 'Arcturus'],
  [71683, -0.01, 'Alpha Centauri', 'Alpha Centauri'],
  [91262, 0.03, 'Chức Nữ (Vega)', 'Vega'],
  [24608, 0.08, 'Capella', 'Capella'],
  [24436, 0.18, 'Rigel', 'Rigel'],
  [37279, 0.4, 'Procyon', 'Procyon'],
  [7588, 0.45, 'Achernar', 'Achernar'],
  [27989, 0.45, 'Betelgeuse', 'Betelgeuse'],
  [68702, 0.61, 'Hadar', 'Hadar'],
  [97649, 0.76, 'Ngưu Lang (Altair)', 'Altair'],
  [60718, 0.77, 'Acrux', 'Acrux'],
  [21421, 0.87, 'Aldebaran', 'Aldebaran'],
  [80763, 1.06, 'Antares', 'Antares'],
  [65474, 0.98, 'Spica', 'Spica'],
  [37826, 1.16, 'Pollux', 'Pollux'],
  [113368, 1.17, 'Fomalhaut', 'Fomalhaut'],
  [102098, 1.25, 'Deneb', 'Deneb'],
  [49669, 1.36, 'Regulus', 'Regulus'],
  [36850, 1.58, 'Castor', 'Castor'],
  [11767, 1.97, 'Sao Bắc Cực (Polaris)', 'Polaris'],
]

const body = new URLSearchParams({
  REQUEST: 'doQuery',
  LANG: 'ADQL',
  FORMAT: 'csv',
  QUERY,
})
const res = await fetch(TAP, { method: 'POST', body })
if (!res.ok) throw new Error(`TAP ${res.status}`)
const [head, ...lines] = (await res.text()).trim().split('\n')
const cols = head.trim().split(',')
const num = (s) => (s === '' || s === undefined ? null : Number(s))
const stars = lines.map((line) => {
  const v = line.trim().split(',')
  const g = (name) => num(v[cols.indexOf(name)])
  const de = g('de')
  const k = YEARS / 3_600_000
  return {
    hip: g('hip'),
    ra: (g('ra') + ((g('pmra') ?? 0) * k) / Math.cos((de * Math.PI) / 180) + 360) % 360,
    dec: de + (g('pmde') ?? 0) * k,
    mag: g('vmag'),
    bv: g('b_v'),
  }
})
for (const s of stars) {
  if (![s.hip, s.ra, s.dec, s.mag].every(Number.isFinite) || Math.abs(s.dec) > 90)
    throw new Error(`Dòng sai: ${JSON.stringify(s)}`)
}
if (stars.length < 8000) throw new Error(`Thiếu sao: ${stars.length}`)
stars.sort((a, b) => a.mag - b.mag)

const round = (v, d) => +v.toFixed(d)
const row = (s) => [round(s.ra, 3), round(s.dec, 3), round(s.mag, 2), round(s.bv ?? 0.6, 2)]
const byHip = new Map(stars.map((s) => [s.hip, s]))
const names = NAMED.map(([hip, mag, vi, en]) => {
  const s = byHip.get(hip)
  if (!s || Math.abs(s.mag - mag) > 0.3) throw new Error(`Không khớp: ${en} (HIP ${hip})`)
  return { id: `hip-${hip}`, vi, en, ra: round(s.ra, 3), dec: round(s.dec, 3), mag: s.mag }
})

writeFileSync(
  resolve(ROOT, 'public/data/bright-stars.json'),
  JSON.stringify({ source: 'ESA Hipparcos (1997), epoch 2025', stars: stars.map(row) }),
)
writeFileSync(
  resolve(ROOT, 'src/data/bright-star-names.json'),
  JSON.stringify({ source: 'ESA Hipparcos (1997), epoch 2025', stars: names }, null, 2) + '\n',
)
console.log(stars.length, 'sao,', names.length, 'có tên')
