#!/usr/bin/env node
/**
 * Tạo dữ liệu tĩnh "hệ hành tinh xa" từ NASA Exoplanet Archive (bảng Planetary Systems Composite
 * Parameters). Chạy tay khi cần làm mới dữ liệu (app KHÔNG gọi mạng lúc chạy; máy chủ không có CORS):
 *
 *   node scripts/fetch-exoplanets.mjs
 *
 * Ghi src/data/exoplanets.json. Giá trị thiếu ghi null, không tự điền. Script dừng nếu một hệ thiếu
 * hành tinh, thiếu chu kỳ / bán trục lớn, hoặc hai quỹ đạo cắt nhau (bảng gộp trộn nhiều bài báo).
 */
import { writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TAP = 'https://exoplanetarchive.ipac.caltech.edu/TAP/sync'
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LY_PER_PC = 3.26156

/**
 * host = tên trong Archive. objectId = sao đã có trong app (danh mục gốc hoặc Gaia): dùng lại mã đó
 * để không có hai mục cho cùng một sao. orbitRef = lấy a và P từ một bài báo duy nhất thay cho bảng gộp.
 */
const SYSTEMS = [
  {
    host: 'Proxima Cen',
    key: 'proxima',
    name: 'Proxima Centauri',
    prefix: 'Proxima',
    objectId: 'proxima-centauri',
  },
  {
    host: "Barnard's star",
    key: 'barnard',
    name: "Barnard's Star",
    vi: 'Sao Barnard',
    prefix: 'Barnard',
    objectId: 'gaia-4472832130942575872',
  },
  {
    host: 'eps Eri',
    key: 'eps-eri',
    name: 'Epsilon Eridani',
    prefix: 'Epsilon Eridani',
    objectId: 'gaia-5164707970261890560',
  },
  { host: 'TRAPPIST-1', key: 'trappist-1', name: 'TRAPPIST-1' },
  { host: '55 Cnc', key: '55-cnc', name: '55 Cancri' },
  { host: 'LHS 1140', key: 'lhs-1140', name: 'LHS 1140' },
  { host: '51 Peg', key: '51-peg', name: '51 Pegasi' },
  { host: 'HD 189733', key: 'hd-189733', name: 'HD 189733' },
  { host: 'TOI-700', key: 'toi-700', name: 'TOI-700' },
  { host: 'K2-18', key: 'k2-18', name: 'K2-18' },
  { host: 'HR 8799', key: 'hr-8799', name: 'HR 8799', orbitRef: 'Zurlo et al. 2016' },
  { host: 'Kepler-186', key: 'kepler-186', name: 'Kepler-186' },
  { host: 'WASP-12', key: 'wasp-12', name: 'WASP-12' },
  { host: 'Kepler-452', key: 'kepler-452', name: 'Kepler-452' },
  { host: 'KOI-351', key: 'kepler-90', name: 'Kepler-90' },
]

const COLUMNS = `hostname,pl_name,pl_letter,sy_snum,sy_pnum,disc_year,discoverymethod,pl_orbper,pl_orbsmax,
pl_orbeccen,pl_rade,pl_rade_reflink,pl_bmasse,pl_bmassprov,pl_eqt,pl_tranmid,pl_controv_flag,
st_spectype,st_teff,st_rad,st_mass,st_lum,sy_dist,glon,glat`

/** CSV có ngoặc kép (trường chứa dấu phẩy và thẻ <a>). */
function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (c !== '\r') field += c
  }
  const [head, ...body] = rows
  return body
    .filter((r) => r.length === head.length)
    .map((r) => Object.fromEntries(head.map((h, k) => [h, r[k]])))
}

async function query(sql) {
  const url = `${TAP}?${new URLSearchParams({ query: sql.replace(/\s+/g, ' '), format: 'csv' })}`
  const res = await fetch(url)
  const text = await res.text()
  if (!res.ok || text.includes('ERROR')) throw new Error(`TAP ${res.status}: ${text.slice(0, 300)}`)
  return parseCsv(text)
}

const quote = (s) => `'${s.replace(/'/g, "''")}'`
const num = (s, digits = 6) => (s === '' || s === undefined ? null : +Number(s).toPrecision(digits))
/** Giá trị xuất hiện nhiều nhất giữa các dòng hành tinh (mỗi dòng có thể theo một bài báo khác). */
function common(rows, column) {
  const count = new Map()
  for (const r of rows) if (r[column] !== '') count.set(r[column], (count.get(r[column]) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
}
const MASS_KIND = {
  Mass: 'mass',
  Msini: 'msini',
  'Msin(i)/sin(i)': 'mass',
  'M-R relationship': 'estimate',
}

/** Lệch quá mức này so với định luật Kepler III: bảng gộp đã trộn a với sao của bài báo khác. */
const KEPLER_TOLERANCE = 0.1

/**
 * Bán trục lớn (AU) khớp với chu kỳ và khối lượng sao. Chu kỳ đo chính xác hơn a nhiều bậc, nên khi
 * một hệ có hành tinh lệch thì tính lại a của cả hệ từ chu kỳ (ghi `aFromPeriod`).
 */
function consistentAxes(planets, massSolar) {
  const axis = (p) => Math.cbrt(massSolar * (p.periodDays / 365.25) ** 2)
  // a ∝ P^(2/3): lệch theo chu kỳ = lệch theo a mũ 3/2.
  const off = (p) => Math.abs((p.aAu / axis(p)) ** 1.5 - 1)
  if (!planets.some((p) => off(p) > KEPLER_TOLERANCE)) return { planets, aFromPeriod: false }
  return {
    planets: planets.map((p) => ({ ...p, aAu: +axis(p).toPrecision(4) })),
    aFromPeriod: true,
  }
}

const hosts = SYSTEMS.map((s) => quote(s.host)).join(',')
const rows = await query(`select ${COLUMNS} from pscomppars where hostname in (${hosts})`)

const systems = []
for (const s of SYSTEMS) {
  const mine = rows.filter((r) => r.hostname === s.host)
  const expected = Number(mine[0]?.sy_pnum)
  // 55 Cnc: sy_pnum đếm cả hành tinh quanh sao đồng hành (hostname khác).
  if (!mine.length || mine.length > expected) throw new Error(`${s.host}: ${mine.length} hành tinh`)
  if (mine.length !== expected)
    console.warn(`${s.host}: có ${mine.length}/${expected} hành tinh của hệ`)

  let orbits = new Map()
  if (s.orbitRef) {
    const tag = s.orbitRef.split(' ')[0].toUpperCase()
    const year = s.orbitRef.match(/\d{4}/)[0]
    const ps = await query(
      `select pl_name,pl_refname,pl_orbper,pl_orbsmax from ps where hostname=${quote(s.host)}`,
    )
    orbits = new Map(
      ps
        .filter((r) => r.pl_refname.toUpperCase().includes(tag) && r.pl_refname.includes(year))
        .map((r) => [r.pl_name, r]),
    )
    if (orbits.size !== mine.length) throw new Error(`${s.host}: thiếu quỹ đạo từ ${s.orbitRef}`)
  }

  const massSolar = num(common(mine, 'st_mass'))
  const raw = mine
    .map((r) => {
      const own = orbits.get(r.pl_name)
      const p = {
        letter: r.pl_letter,
        archiveName: r.pl_name,
        year: Number(r.disc_year),
        method: r.discoverymethod,
        periodDays: num((own ?? r).pl_orbper, 12),
        aAu: num((own ?? r).pl_orbsmax),
        e: own ? null : num(r.pl_orbeccen),
        radiusEarth: num(r.pl_rade),
        radiusEstimated: r.pl_rade_reflink.includes('CALCULATED_VALUE'),
        massEarth: num(r.pl_bmasse),
        massKind: MASS_KIND[r.pl_bmassprov] ?? 'estimate',
        conjunctionJd: num(r.pl_tranmid, 13),
        // Hành tinh chụp trực tiếp: nhiệt độ đo từ ánh sáng của chính nó (còn nóng từ lúc hình thành).
        ownTempK: r.discoverymethod === 'Imaging' ? num(r.pl_eqt) : null,
        disputed: r.pl_controv_flag === '1',
      }
      if (!p.periodDays || !p.aAu || !p.radiusEarth) throw new Error(`${r.pl_name}: thiếu số liệu`)
      return p
    })
    .sort((a, b) => a.aAu - b.aAu)
  const { planets, aFromPeriod } = consistentAxes(raw, massSolar)
  for (let i = 1; i < planets.length; i++) {
    const [p, q] = [planets[i - 1], planets[i]]
    if (p.aAu * (1 + (p.e ?? 0)) >= q.aAu * (1 - (q.e ?? 0)))
      throw new Error(`${p.archiveName} và ${q.archiveName}: quỹ đạo cắt nhau`)
  }

  const parsecs = num(common(mine, 'sy_dist'))
  systems.push({
    key: s.key,
    archiveName: s.host,
    name: s.vi ?? s.name,
    ...(s.vi ? { nameEn: s.name } : {}),
    planetPrefix: s.prefix ?? s.name,
    ...(s.objectId ? { objectId: s.objectId } : {}),
    l: num(common(mine, 'glon'), 8),
    b: num(common(mine, 'glat'), 8),
    distanceLy: +(parsecs * LY_PER_PC).toFixed(3),
    starCount: Number(mine[0].sy_snum),
    star: {
      spectralType: common(mine, 'st_spectype') || null,
      teffK: num(common(mine, 'st_teff')),
      radiusSolar: num(common(mine, 'st_rad')),
      massSolar,
      luminositySolar: +Math.pow(10, Number(common(mine, 'st_lum'))).toPrecision(4),
    },
    ...(s.orbitRef ? { orbitRef: s.orbitRef } : {}),
    ...(aFromPeriod ? { aFromPeriod } : {}),
    planets,
  })
}

const out = {
  source: 'NASA Exoplanet Archive — Planetary Systems Composite Parameters (pscomppars)',
  doi: '10.26133/NEA13',
  generated: new Date().toISOString().slice(0, 10),
  systems,
}
const file = resolve(ROOT, 'src/data/exoplanets.json')
writeFileSync(file, JSON.stringify(out, null, 2) + '\n')
console.log(
  `${systems.length} hệ, ${systems.reduce((n, s) => n + s.planets.length, 0)} hành tinh → ${file}`,
)
for (const s of systems)
  console.log(s.name, s.distanceLy, JSON.stringify(s.star), s.planets.map((p) => p.letter).join(''))
