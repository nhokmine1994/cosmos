#!/usr/bin/env node
/**
 * Dựng ảnh dải Ngân Hà thật từ Gaia DR3: cộng ánh sáng của các sao cấp 9–19 theo từng ô trời
 * (HEALPix bậc 6, ô rộng 0,9°) rồi chiếu ra bản đồ theo toạ độ thiên hà. Chạy tay khi cần (app KHÔNG
 * gọi mạng lúc chạy):
 *
 *   node scripts/fetch-milky-way.mjs
 *
 * Ghi public/data/milky-way.png — xám 8 bit, 720×360; cột = kinh độ thiên hà 0→360°, hàng = vĩ độ
 * +90→−90°; giá trị = căn bậc hai của độ sáng so với vùng sáng nhất.
 */
import { writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const TAP = 'https://gea.esac.esa.int/tap-server/tap/async'
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../public/data/milky-way.png')
const WIDTH = 720
const HEIGHT = 360
const NSIDE = 64
const CELLS = 12 * NSIDE * NSIDE
/** source_id chứa số ô HEALPix bậc 12 (nested) ở các bit cao; chia thêm 4^6 để về bậc 6. */
const CELL = `source_id / ${2 ** 35 * 4 ** 6}`
/** Sao mờ rất nhiều nên chỉ lấy một mẫu ngẫu nhiên rồi nhân lên. */
const SAMPLE = 30_000_000
const TOTAL = 1_811_709_771

const QUERIES = [
  [
    1,
    `SELECT ${CELL} AS cell, SUM(phot_g_mean_flux) AS light FROM gaiadr3.gaia_source WHERE phot_g_mean_mag BETWEEN 9 AND 13 GROUP BY cell`,
  ],
  [
    TOTAL / SAMPLE,
    `SELECT ${CELL} AS cell, SUM(phot_g_mean_flux) AS light FROM gaiadr3.gaia_source WHERE random_index < ${SAMPLE} AND phot_g_mean_mag > 13 AND phot_g_mean_mag < 19 GROUP BY cell`,
  ],
]

async function query(adql) {
  const body = new URLSearchParams({
    REQUEST: 'doQuery',
    LANG: 'ADQL',
    FORMAT: 'csv',
    PHASE: 'RUN',
    QUERY: adql,
  })
  const job = (await fetch(TAP, { method: 'POST', body })).url
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 5000))
    const phase = /phase>(\w+)</.exec(await (await fetch(job)).text())?.[1]
    if (phase === 'ERROR' || phase === 'ABORTED') throw new Error(`TAP ${phase}`)
    if (phase !== 'COMPLETED') continue
    const csv = await (await fetch(`${job}/results/result`)).text()
    return csv
      .trim()
      .split('\n')
      .slice(1)
      .map((l) => l.split(',').map(Number))
  }
  throw new Error('TAP timeout')
}

/** Xen kẽ bit của hai toạ độ trong mặt (thứ tự nested). */
function interleave(x, y) {
  let out = 0
  for (let b = 0; b < 6; b++) out |= (((x >> b) & 1) << (2 * b)) | (((y >> b) & 1) << (2 * b + 1))
  return out
}

/** Số ô HEALPix nested chứa hướng (z = sin vĩ độ, phi = kinh độ rad); Górski và cộng sự 2005. */
function healpix(z, phi) {
  const tt = ((((phi / (Math.PI / 2)) % 4) + 4) % 4) % 4
  const clamp = (v) => Math.min(NSIDE - 1, Math.max(0, v))
  if (Math.abs(z) <= 2 / 3) {
    const a = NSIDE * (0.5 + tt)
    const b = NSIDE * z * 0.75
    const jp = Math.floor(a - b)
    const jm = Math.floor(a + b)
    const ifp = Math.floor(jp / NSIDE)
    const ifm = Math.floor(jm / NSIDE)
    const face = ifp === ifm ? (ifp & 3) + 4 : ifp < ifm ? ifp & 3 : (ifm & 3) + 8
    return face * NSIDE * NSIDE + interleave(jm & (NSIDE - 1), NSIDE - 1 - (jp & (NSIDE - 1)))
  }
  const ntt = Math.min(3, Math.floor(tt))
  const tp = tt - ntt
  const tmp = NSIDE * Math.sqrt(3 * (1 - Math.abs(z)))
  const jp = clamp(Math.floor(tp * tmp))
  const jm = clamp(Math.floor((1 - tp) * tmp))
  return z >= 0
    ? ntt * NSIDE * NSIDE + interleave(NSIDE - 1 - jm, NSIDE - 1 - jp)
    : (ntt + 8) * NSIDE * NSIDE + interleave(jp, jm)
}

/** Hướng xích đạo → thiên hà (IAU 1958, J2000); dùng chuyển vị để đi ngược lại. */
const TO_GALACTIC = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
]
function cellAt(l, b) {
  const g = [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)]
  const [x, y, z] = [0, 1, 2].map(
    (k) => TO_GALACTIC[0][k] * g[0] + TO_GALACTIC[1][k] * g[1] + TO_GALACTIC[2][k] * g[2],
  )
  return healpix(z, Math.atan2(y, x))
}

function png(pixels) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
    return n >>> 0
  })
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    let c = 0xffffffff
    for (const v of body) c = crcTable[(c ^ v) & 255] ^ (c >>> 8)
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE((c ^ 0xffffffff) >>> 0, body.length + 4)
    return out
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(WIDTH, 0)
  header.writeUInt32BE(HEIGHT, 4)
  header[8] = 8 // 8 bit, xám
  const rows = Buffer.alloc((WIDTH + 1) * HEIGHT)
  for (let y = 0; y < HEIGHT; y++) {
    rows[y * (WIDTH + 1)] = 1 // bộ lọc "Sub"
    for (let x = 0; x < WIDTH; x++) {
      const i = y * WIDTH + x
      rows[y * (WIDTH + 1) + 1 + x] = (pixels[i] - (x ? pixels[i - 1] : 0)) & 255
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const cells = new Float64Array(CELLS)
for (const [weight, adql] of QUERIES) {
  const rows = await query(adql)
  if (rows.length < CELLS * 0.95) throw new Error(`chỉ có ${rows.length} ô`)
  for (const [cell, light] of rows) cells[cell] += light * weight
}

const RAD = Math.PI / 180
const map = new Float64Array(WIDTH * HEIGHT)
const STEPS = [-0.9, -0.45, 0, 0.45, 0.9]
for (let y = 0; y < HEIGHT; y++) {
  const b = 90 - ((y + 0.5) * 180) / HEIGHT
  for (let x = 0; x < WIDTH; x++) {
    const l = ((x + 0.5) * 360) / WIDTH
    // Làm mượt ~1° bằng trung bình có trọng số các điểm quanh hướng này.
    let sum = 0
    let weight = 0
    for (const db of STEPS) {
      for (const dl of STEPS) {
        const w = Math.exp(-(db * db + dl * dl) / 0.6)
        const lat = Math.max(-89.99, Math.min(89.99, b + db))
        sum += w * cells[cellAt((l + dl / Math.cos(lat * RAD)) * RAD, lat * RAD)]
        weight += w
      }
    }
    map[y * WIDTH + x] = sum / weight
  }
}
const peak = [...map].sort((a, b) => a - b)[Math.floor(map.length * 0.9999)]
const pixels = Uint8Array.from(map, (v) => Math.round(255 * Math.sqrt(Math.min(1, v / peak))))

// Kiểm tra: tâm Ngân Hà sáng hơn hẳn phía đối diện, đĩa sáng hơn hẳn hai cực.
const at = (l, b) => pixels[Math.floor((90 - b) * 2) * WIDTH + Math.floor(l * 2)]
const mean = (b) => Array.from({ length: 360 }, (_, l) => at(l, b)).reduce((s, v) => s + v, 0) / 360
if (!(at(2, -4) > 1.5 * at(180, 0) && mean(0) > 2 * mean(60) && mean(0) > 2 * mean(-60)))
  throw new Error(`bản đồ sai: ${at(2, -4)} ${at(180, 0)} ${mean(0)} ${mean(60)} ${mean(-60)}`)
const file = png(pixels)
writeFileSync(OUT, file)
console.log(
  `${OUT}: ${(file.length / 1024).toFixed(0)} KB; đĩa ${mean(0).toFixed(0)}, cực ${mean(60).toFixed(0)}`,
)
