#!/usr/bin/env node
/**
 * Tạo dữ liệu tĩnh "sao lân cận" từ Gaia DR3 (ESA/Gaia/DPAC, CC BY-SA 3.0 IGO).
 * Chạy tay khi cần làm mới dữ liệu (app KHÔNG gọi mạng lúc chạy):
 *
 *   node scripts/fetch-gaia-nearby.mjs
 *
 * Ghi:
 *   public/data/gaia-nearby.json  — mọi sao thị sai > 50 mas (≲ 65 ly), sai số tương đối < 20 %
 *   src/data/gaia-named.json      — các sao có tên (đóng gói sẵn để tìm kiếm / Inspector)
 *
 * Tên sao lấy theo số Hipparcos qua bảng nối gaiadr3.hipparcos2_best_neighbour, hoặc theo vị trí
 * (sao không có trong Hipparcos). Mỗi tên được kiểm tra lại bằng thị sai kỳ vọng (±10 %).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TAP = 'https://gea.esac.esa.int/tap-server/tap/sync'
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const NEARBY_QUERY = `SELECT source_id, l, b, parallax, parallax_error, phot_g_mean_mag, bp_rp
FROM gaiadr3.gaia_source
WHERE parallax > 50 AND parallax_over_error > 5 AND phot_g_mean_mag IS NOT NULL`

/**
 * Sao có tên. hip = số Hipparcos; hoặc pos = [l, b] (độ) cho sao không có trong Hipparcos.
 * ly = khoảng cách kỳ vọng (để kiểm tra khớp). catalogId = trùng thiên thể đã có trong danh mục
 * gốc (không tạo mục riêng).
 */
const NAMED = [
  {
    hip: 70890,
    ly: 4.24,
    vi: 'Proxima Centauri',
    en: 'Proxima Centauri',
    catalogId: 'proxima-centauri',
  },
  { hip: 87937, ly: 5.96, vi: 'Sao Barnard', en: "Barnard's Star" },
  { pos: [244.06, 56.12], ly: 7.86, vi: 'Wolf 359', en: 'Wolf 359' },
  { hip: 54035, ly: 8.31, vi: 'Lalande 21185', en: 'Lalande 21185' },
  { pos: [175.5, -75.7], ly: 8.73, vi: 'Luyten 726-8', en: 'Luyten 726-8' },
  { hip: 92403, ly: 9.7, vi: 'Ross 154', en: 'Ross 154' },
  { pos: [109.94, -16.95], ly: 10.3, vi: 'Ross 248', en: 'Ross 248' },
  { pos: [195.84, -48.05], ly: 10.47, vi: 'Epsilon Eridani', en: 'Epsilon Eridani' },
  { hip: 114046, ly: 10.72, vi: 'Lacaille 9352', en: 'Lacaille 9352' },
  { hip: 57548, ly: 11.01, vi: 'Ross 128', en: 'Ross 128' },
  { hip: 104214, ly: 11.4, vi: '61 Cygni A', en: '61 Cygni A' },
  { hip: 104217, ly: 11.4, vi: '61 Cygni B', en: '61 Cygni B' },
  { hip: 91768, ly: 11.5, vi: 'Struve 2398 A', en: 'Struve 2398 A' },
  { hip: 91772, ly: 11.5, vi: 'Struve 2398 B', en: 'Struve 2398 B' },
  { hip: 1475, ly: 11.6, vi: 'Groombridge 34 A', en: 'Groombridge 34 A' },
  { hip: 108870, ly: 11.9, vi: 'Epsilon Indi A', en: 'Epsilon Indi A' },
  { hip: 8102, ly: 11.9, vi: 'Tau Ceti', en: 'Tau Ceti' },
  { hip: 36208, ly: 12.35, vi: 'Sao Luyten', en: "Luyten's Star" },
  { pos: [160.3, -37.0], ly: 12.5, vi: 'Sao Teegarden', en: "Teegarden's Star" },
  { hip: 24186, ly: 12.83, vi: 'Sao Kapteyn', en: "Kapteyn's Star" },
  { hip: 105090, ly: 12.95, vi: 'Lacaille 8760', en: 'Lacaille 8760' },
]

/** Thị sai (mas) × khoảng cách (ly) = 1000 × 3,26156. */
const MAS_PER_LY = 1000 * 3.26156

async function tap(query) {
  const body = new URLSearchParams({
    REQUEST: 'doQuery',
    LANG: 'ADQL',
    FORMAT: 'csv',
    QUERY: query,
  })
  const res = await fetch(TAP, { method: 'POST', body })
  if (!res.ok) throw new Error(`Gaia TAP ${res.status}: ${await res.text()}`)
  const [header, ...lines] = (await res.text()).trim().split(/\r?\n/)
  const cols = header.split(',')
  return lines.map((line) => {
    const v = line.split(',')
    return Object.fromEntries(cols.map((c, i) => [c, v[i] === '' ? null : v[i]]))
  })
}

const round = (x, d) => (x === null ? null : Number(Number(x).toFixed(d)))

function angularDeg(l1, b1, l2, b2) {
  const r = Math.PI / 180
  const c =
    Math.sin(b1 * r) * Math.sin(b2 * r) +
    Math.cos(b1 * r) * Math.cos(b2 * r) * Math.cos((l1 - l2) * r)
  return Math.acos(Math.min(1, Math.max(-1, c))) / r
}

async function main() {
  console.log('Truy vấn Gaia DR3 (sao lân cận)…')
  const rows = await tap(NEARBY_QUERY)
  const stars = rows
    .map((r) => ({
      id: r.source_id,
      l: round(r.l, 4),
      b: round(r.b, 4),
      plx: round(r.parallax, 3),
      g: round(r.phot_g_mean_mag, 2),
      bprp: round(r.bp_rp, 2),
    }))
    .sort((a, b) => b.plx - a.plx)
  console.log(`  ${stars.length} sao`)

  const hips = NAMED.filter((n) => n.hip).map((n) => n.hip)
  const hipRows = await tap(
    `SELECT h.original_ext_source_id AS hip, h.source_id FROM gaiadr3.hipparcos2_best_neighbour AS h WHERE h.original_ext_source_id IN (${hips.join(',')})`,
  )
  const byHip = new Map(hipRows.map((r) => [Number(r.hip), r.source_id]))
  const byId = new Map(stars.map((s) => [s.id, s]))

  const named = []
  for (const n of NAMED) {
    const expected = MAS_PER_LY / n.ly
    let star = n.hip ? byId.get(byHip.get(n.hip)) : undefined
    if (!star && n.pos) {
      star = stars
        .filter((s) => angularDeg(s.l, s.b, n.pos[0], n.pos[1]) < 2)
        .filter((s) => Math.abs(s.plx / expected - 1) < 0.1)
        .sort((a, b) => a.g - b.g)[0]
    }
    if (!star || Math.abs(star.plx / expected - 1) > 0.1) {
      console.warn(`  ! bỏ qua ${n.en}: không khớp trong Gaia DR3`)
      continue
    }
    named.push({ ...star, vi: n.vi, en: n.en, ...(n.catalogId ? { catalogId: n.catalogId } : {}) })
    console.log(`  ✓ ${n.en} → Gaia DR3 ${star.id} (${(MAS_PER_LY / star.plx).toFixed(2)} ly)`)
  }

  const meta = {
    source: 'ESA Gaia DR3 (gaiadr3.gaia_source), Gaia Collaboration 2023, A&A 674, A1',
    license: 'CC BY-SA 3.0 IGO — © ESA/Gaia/DPAC',
    query: NEARBY_QUERY.replace(/\s+/g, ' '),
    generated: new Date().toISOString().slice(0, 10),
  }
  const out = resolve(ROOT, 'public/data/gaia-nearby.json')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(
    out,
    JSON.stringify({
      ...meta,
      fields: ['id', 'l', 'b', 'plx', 'g', 'bprp'],
      stars: stars.map((s) => [s.id, s.l, s.b, s.plx, s.g, s.bprp]),
    }) + '\n',
  )
  writeFileSync(
    resolve(ROOT, 'src/data/gaia-named.json'),
    JSON.stringify({ ...meta, stars: named }, null, 2) + '\n',
  )
  console.log(`Đã ghi ${out} và src/data/gaia-named.json (${named.length} sao có tên).`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
