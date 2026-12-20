// Quay hình từng đoạn của video hướng dẫn trên Chrome headless (DevTools Protocol).
// node scripts/video/record.mjs <chrome.exe> <thư mục làm việc> <cổng debug> <url dev server> <ffmpeg.exe> [đoạn,đoạn…] [--draft] [--lang=vi]
// Cần chạy voice.mjs trước. Bản nháp: ~2 ảnh mỗi giây vào <thư mục>/draft thay vì video.
// Vị trí dùng trong đoạn "location" là toạ độ giả; vị trí thật của máy không được đọc.
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readArgs, readScript } from './script.mjs'

const { lang, args } = readArgs()
const draft = args.includes('--draft')
const [exe, dir, port, url, ffmpeg, only] = args.filter((a) => a !== '--draft')
const wanted = only ? only.split(',') : null
const FPS = 60
const DT = 1000 / FPS
const W = 1920
const H = 1080
const FAKE = { latitude: -33.8568, longitude: 151.2153, accuracy: 40 }
const FUJI = { lat: 35.3606, lon: 138.7274 }
const voice = JSON.parse(readFileSync(join(dir, 'voice.json'), 'utf8'))
/** Nhãn giao diện: các đoạn dưới đây viết bằng tiếng Anh, quay bản tiếng Việt thì tra ở đây. */
const VI = {
  Skip: 'Bỏ qua',
  Search: 'Tìm kiếm',
  'Carina Nebula': 'Tinh vân Thuyền Để',
  Deselect: 'Bỏ chọn',
  'Enter the Solar System': 'Vào Hệ Mặt Trời',
  '1 day/s': '1 ngày/s',
  '1 month/s': '1 tháng/s',
  'Back to now': 'Về hiện tại',
  'My location': 'Vị trí của tôi',
  Continue: 'Tiếp tục',
  'Exoplanet systems': 'Hệ hành tinh xa',
  '+ Planet': '+ Hành tinh',
  'Position on orbit': 'Vị trí trên quỹ đạo',
  Size: 'Kích thước',
  'Gas giant': 'Khí khổng lồ',
  Rings: 'Vành đai',
  Create: 'Tạo',
  'Gravity sandbox': 'Hộp cát trọng lực',
  Star: 'Sao',
  Scenario: 'Kịch bản',
  'Close sandbox': 'Đóng hộp cát',
  'Back to galaxy overview': 'Về toàn cảnh thiên hà',
  Settings: 'Cài đặt',
  'Search: ': 'Tìm kiếm: ',
}
const tr = (label) => (lang === 'vi' ? (VI[label] ?? label) : label)
/** Nút của ngôn ngữ đang quay và của ngôn ngữ kia (giữ nguyên chữ ở cả hai giao diện). */
const [OWN, OTHER] = lang === 'vi' ? ['Tiếng Việt', 'English'] : ['English', 'Tiếng Việt']
const realSleep = (ms) => new Promise((r) => setTimeout(r, ms))

const profile = join(dir, 'profile')
rmSync(profile, { recursive: true, force: true })
for (const d of ['clips', 'draft']) mkdirSync(join(dir, d), { recursive: true })
const chrome = spawn(
  exe,
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    `--window-size=${W},${H}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--use-angle=d3d11',
    'about:blank',
  ],
  { stdio: 'ignore' },
)
let page
for (let i = 0; i < 60 && !page; i++) {
  await realSleep(250)
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
    page = list.find((t) => t.type === 'page')
  } catch {}
}
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r, { once: true }))
let nextId = 0
const pending = new Map()
const errors = []
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id) {
    pending.get(m.id)?.(m)
    pending.delete(m.id)
  }
  if (m.method === 'Fetch.requestPaused')
    void send('Fetch.fulfillRequest', {
      requestId: m.params.requestId,
      responseCode: 200,
      responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }],
      body: Buffer.from('export const Perf = () => null').toString('base64'),
    })
  if (m.method === 'Runtime.exceptionThrown')
    errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
    errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '))
})
const send = (method, params = {}) =>
  new Promise((ok, fail) => {
    const id = ++nextId
    const timer = setTimeout(() => fail(new Error(`timeout: ${method}`)), 30_000)
    pending.set(id, (m) => {
      clearTimeout(timer)
      if (m.error) fail(new Error(`${method}: ${m.error.message}`))
      else ok(m.result)
    })
    ws.send(JSON.stringify({ id, method, params }))
  })
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails)
    throw new Error(`${r.exceptionDetails.exception?.description}\n${expression}`)
  return r.result.value
}

// ---- Khung hình ----
const s = { x: 1180, y: 620, cursor: 1, down: false, ring: 0, key: '', keyAlpha: 0, end: 0 }
let keyHeld = false
let capture = null // { id, frame, marks, ffmpeg }
let speechEnd = 0
let clips = {}
try {
  clips = JSON.parse(readFileSync(join(dir, 'clips.json'), 'utf8'))
} catch {}

async function frame() {
  if (!s.down) s.ring = Math.max(0, s.ring - 1 / 24)
  s.keyAlpha = keyHeld ? 1 : Math.max(0, s.keyAlpha - 1 / 30)
  const loading = await ev(
    `(__clock.step(${DT}, ${JSON.stringify(s)}), __cosmos.surface().grounded && __cosmos.surface().loading)`,
  )
  if (!capture) return
  // Đang tải ô bản đồ: cho trang thêm thời gian thật để dựng hình.
  if (loading) await realSleep(60)
  const n = capture.frame++
  if (draft) {
    // Bản nháp không chờ chụp ảnh: chậm lại cho mạng kịp tải.
    if (n % 30) return realSleep(12)
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })
    const name = `${capture.id}-${String(n).padStart(5, '0')}.jpg`
    writeFileSync(join(dir, 'draft', name), Buffer.from(r.data, 'base64'))
    return
  }
  const r = await send('Page.captureScreenshot', {
    format: 'jpeg',
    quality: 95,
    optimizeForSpeed: true,
  })
  const pipe = capture.ffmpeg.stdin
  if (!pipe.write(Buffer.from(r.data, 'base64'))) await new Promise((ok) => pipe.once('drain', ok))
}
const wait = async (seconds) => {
  for (let i = Math.round(seconds * FPS); i > 0; i--) await frame()
}
/** Bước khung hình tới khi biểu thức đúng (tối đa `max` giây của video). */
const until = async (expression, max = 15) => {
  for (let i = 0; i < max * FPS; i++) {
    if (i % 6 === 0 && (await ev(expression))) return
    await frame()
  }
  throw new Error(`không thấy: ${expression}`)
}
/** Chờ ngoài đời (tải ô bản đồ) mà video đứng yên. */
const load = async (max = 25_000) => {
  for (const end = Date.now() + max; Date.now() < end;) {
    const d = await ev(
      `(() => { const s = __cosmos.surface(); return s.grounded && !s.loading && s.showsImagery })()`,
    )
    if (d) return
    await ev(`__clock.step(1, ${JSON.stringify(s)})`)
    await realSleep(60)
  }
  console.log('  (hết giờ chờ tải)')
}
const ease = (t) => t * t * (3 - 2 * t)

// ---- Lời thoại ----
/** Bắt đầu câu `i` khi câu trước đã xong `gap` giây. */
async function say(i, gap = 0.4) {
  await spoken(gap)
  if (!capture) return
  capture.marks.push({ line: i, frame: capture.frame })
  speechEnd = capture.frame + voice[capture.id][i].seconds * FPS
}
async function spoken(gap = 0) {
  while (capture && capture.frame < speechEnd + (speechEnd ? gap * FPS : 0)) await frame()
}

// ---- Thao tác ----
const BUTTON = { left: 1, right: 2 }
const mouse = (type, extra = {}) =>
  send('Input.dispatchMouseEvent', { type, x: s.x, y: s.y, ...extra })
async function move(x, y, seconds = 0.7, button = null) {
  const [x0, y0] = [s.x, s.y]
  const n = Math.max(1, Math.round(seconds * FPS))
  for (let i = 1; i <= n; i++) {
    const k = ease(i / n)
    s.x = x0 + (x - x0) * k
    s.y = y0 + (y - y0) * k
    await mouse('mouseMoved', button ? { button, buttons: BUTTON[button] } : {})
    await frame()
  }
}
async function press(button = 'left', clickCount = 1) {
  s.down = true
  s.ring = 1
  await mouse('mousePressed', { button, buttons: BUTTON[button], clickCount })
}
async function release(button = 'left', clickCount = 1) {
  s.down = false
  await mouse('mouseReleased', { button, buttons: 0, clickCount })
}
async function clickHere(count = 1) {
  for (let i = 1; i <= count; i++) {
    await press('left', i)
    await wait(0.08)
    await release('left', i)
    if (i < count) await wait(0.08)
  }
  await wait(0.1)
}
async function drag(dx, dy, seconds, button = 'left') {
  await press(button)
  await wait(0.1)
  await move(s.x + dx, s.y + dy, seconds, button)
  await wait(0.08)
  await release(button)
}
/** Lăn chuột: `clicks` nấc (âm = phóng to) trải đều trong `seconds`. */
async function wheel(clicks, seconds) {
  const n = Math.round(seconds * FPS)
  for (let i = 0; i < n; i++) {
    await mouse('mouseWheel', { deltaX: 0, deltaY: (clicks * 100) / n })
    await frame()
  }
}
const KEYS = {
  Slash: ['/', 191],
  Enter: ['Enter', 13],
  Escape: ['Escape', 27],
  ArrowDown: ['ArrowDown', 40],
}
async function key(code, seconds = 0.12, label = code.replace('Key', '')) {
  const [k, vk] = KEYS[code] ?? [code.slice(3).toLowerCase(), code.charCodeAt(3)]
  const p = { code, key: k, windowsVirtualKeyCode: vk }
  s.key = label
  keyHeld = true
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...p })
  await wait(seconds)
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p })
  keyHeld = false
}
async function type(text) {
  for (const c of text) {
    await send('Input.insertText', { text: c })
    await wait(0.11)
  }
}
/** Tâm phần tử theo chữ trên nút hoặc aria-label. */
const FIND = `(t) => {
  const seen = (e) => e.getClientRects().length > 0
  const all = [...document.querySelectorAll('button,a,label,input,select,[role=option],[aria-label]')].filter(seen)
  const name = (e) => e.getAttribute('aria-label') ?? ''
  return all.find((e) => e.textContent.trim() === t) ?? all.find((e) => name(e) === t) ??
    all.find((e) => name(e).startsWith(t)) ?? all.find((e) => e.textContent.trim().startsWith(t))
}`
const box = async (name) => {
  const b = await ev(
    `(() => { const e = (${FIND})(${JSON.stringify(tr(name))}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } })()`,
  )
  if (!b) throw new Error(`không thấy phần tử: ${name}`)
  return b
}
async function point(name, seconds = 0.7) {
  const b = await box(name)
  await move(b.x + b.w / 2, b.y + b.h / 2, seconds)
}
async function click(name, seconds = 0.7) {
  await point(name, seconds)
  await wait(0.12)
  await clickHere()
}
/** Kéo con trượt `name` tới tỉ lệ `to` (0–1). */
async function slide(name, to, seconds = 0.8) {
  const r = await ev(
    `(() => { const i = [...document.querySelectorAll('input[type=range]')].find((i) => (i.getAttribute('aria-label') ?? i.closest('label')?.textContent ?? i.parentElement.textContent).trim().startsWith(${JSON.stringify(tr(name))})); if (!i) return null; i.scrollIntoView({ block: 'nearest' }); const b = i.getBoundingClientRect(); return { x: b.x, y: b.y + b.height / 2, w: b.width, at: (i.value - i.min) / (i.max - i.min) } })()`,
  )
  if (!r) throw new Error(`không thấy con trượt: ${name}`)
  const at = (k) => r.x + 8 + (r.w - 16) * k
  await move(at(r.at), r.y, 0.5)
  await press()
  await move(at(to), r.y, seconds, 'left')
  await release()
}
const ui = async (visible) => {
  for (let i = 1; i <= 12; i++) {
    s.cursor = visible ? i / 12 : 1 - i / 12
    await frame()
  }
}
/** Vị trí một hành tinh trên màn hình (px), theo camera của thang hệ sao. */
const bodyOnScreen = (id) =>
  ev(`(() => {
    const { viewpoint: p, navigator: n } = __cosmos.system()
    const c = __cosmos.get().camera.clone()
    c.position.copy(p.position); c.quaternion.copy(p.quaternion); c.near = 1e-7; c.far = 1e7
    c.updateProjectionMatrix(); c.updateMatrixWorld(true)
    const v = c.position.clone()
    if (!n.bodyPosition(${JSON.stringify(id)}, v)) throw new Error('không thấy ' + ${JSON.stringify(id)})
    v.project(c)
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }
  })()`)
const rig = (call) => ev(`(__cosmos.rig().${call}, true)`)
/** Đứng sẵn ở nơi bắt đầu một đoạn khi quay lẻ (không ghi hình). */
const ground = (p, range, tilt, seconds, heading = 0) =>
  rig(
    `setView({ scale: 'system', anchor: 'earth', position: [0,0,0.05], target: [0,0,0], surface: { lat: ${p.lat}, lon: ${p.lon}, range: ${range / 6371}, heading: ${heading}, tilt: ${tilt} } }, ${seconds})`,
  )

// ---- Các đoạn ----
const segments = {
  async splash() {
    await wait(0.8)
    await say(0)
    await wait(2.2)
    await say(1)
    await click(OWN, 0.9)
    await point('ENTER COSMOS', 0.9)
    await wait(0.3)
    await point('CONTINUE WINDOWED', 0.8)
    await spoken(0.3)
    await clickHere()
  },
  async tour() {
    await until(`!!document.querySelector('#onboarding-title')`)
    await say(0)
    await wait(1.6)
    await say(1)
    await point('Skip', 0.9)
    await wait(0.6)
    await clickHere()
    await spoken(0.3)
  },
  async controls() {
    await move(1120, 470, 0.6)
    await say(0)
    await say(1)
    await drag(-420, -60, 1.5)
    await say(2)
    await move(900, 520, 0.3)
    await drag(230, 60, 1.3, 'right')
    await wheel(-14, 1.0)
    await wheel(10, 0.8)
    await say(3)
    await spoken(-3.1)
    await key('KeyW', 0.8)
    await key('KeyS', 0.8)
    await key('KeyA', 0.8)
    await key('KeyD', 0.8)
    await spoken(0.4)
  },
  async galaxy() {
    await say(0)
    await click('Search', 0.8)
    await wait(0.3)
    await type('carina')
    await wait(0.4)
    await click('Carina Nebula', 0.5)
    await say(1)
    await move(1150, 600, 0.8)
    await wait(1.2)
    await click('Deselect', 0.7)
    await say(2)
    await move(1150, 600, 0.6)
    await drag(-180, -210, 1.8)
    await wheel(4, 1)
    await spoken(0.5)
  },
  async 'solar-system'() {
    await click('Search', 0.6)
    await type(lang === 'vi' ? 'mặt trời' : 'sun')
    await wait(0.2)
    await key('Enter')
    await say(0)
    await wait(1.6)
    await click('Enter the Solar System', 0.9)
    await wait(0.6)
    await click('Deselect', 0.6)
    await move(1100, 560, 0.8)
    await say(1)
    await wait(1.2)
    await move(1100, 420, 0.3)
    await drag(60, 190, 1.4)
    await wheel(-25, 2.2)
    await say(2)
    await click('1 month/s', 0.8)
    await spoken(1.2)
    await say(3)
    await click('Back to now', 0.8)
    await spoken(0.6)
  },
  async earth() {
    await say(0)
    await ground(FUJI, 9000, 0, 3.2)
    await move(960, 560, 1)
    // Chờ bay xong (hướng Bắc ở trên) rồi mới lăn chuột.
    await wait(4.2)
    await say(1)
    await wheel(-34, 4)
    await say(2)
    await wheel(-14, 2.2)
    await load()
    await say(3)
    await drag(0, -330, 1.8, 'right')
    await load()
    await move(700, 560, 0.5)
    await drag(300, 0, 2.6, 'right')
    await spoken(0.8)
  },
  async location() {
    await say(0)
    await click('My location', 0.9)
    await say(1)
    await wait(2.6)
    await point('Continue', 0.8)
    await spoken(0.2)
    await clickHere()
    await until(`!!document.querySelector('[data-testid=my-location-pin]')`)
    await say(2)
    await move(1250, 620, 0.8)
    await spoken(0.2)
    await wheel(6, 1.4)
    await wait(0.6)
  },
  async exoplanets() {
    await say(0)
    await wait(1)
    await click('Exoplanet systems', 0.9)
    await say(1)
    await wait(1.4)
    await click('TRAPPIST-1', 0.9)
    await move(1150, 640, 0.8)
    await until(`__cosmos.system().navigator.hostId() === 'exo-trappist-1'`)
    await spoken(0.2)
    await say(2)
    await click('Deselect', 0.6)
    await click('1 day/s', 0.8)
    await move(1150, 640, 0.6)
    await wheel(-5, 1)
    await drag(160, 90, 2)
    await spoken(0.8)
    await click('Back to now', 0.7)
    await say(3)
    const planet = await bodyOnScreen('exo-trappist-1-e')
    await move(planet.x, planet.y, 0.8)
    await clickHere(2)
    await move(1150, 760, 0.8)
    await wait(2)
    await drag(-240, -30, 2)
    await spoken(0.8)
    await click('Deselect', 0.6)
  },
  async studio() {
    await rig(`focusSystemBody('sun', 3.2)`)
    await say(0)
    await move(1100, 420, 0.5)
    await wait(2.4)
    await drag(0, 170, 0.9)
    await click('Creation Studio', 0.8)
    await wait(0.3)
    await click('+ Planet', 0.6)
    await say(1)
    const name = await ev(
      `(() => { const b = document.querySelector('form input').getBoundingClientRect(); return { x: b.x + 120, y: b.y + b.height / 2 } })()`,
    )
    await move(name.x, name.y, 0.5)
    await clickHere(3)
    await type('Aurora')
    await slide('Position on orbit', 0.12)
    await slide('Size', 0.72)
    await click('Gas giant', 0.5)
    await click('Rings', 0.5)
    await say(2)
    await click('Create', 0.6)
    await wait(0.4)
    await click('Aurora', 0.6)
    await move(1150, 700, 0.8)
    await wait(2.6)
    await drag(-260, 40, 1.6)
    await spoken(0.6)
    await click('Deselect', 0.6)
  },
  async sandbox() {
    await say(0)
    await click('Gravity sandbox', 0.9)
    await spoken(0.2)
    await say(1)
    await move(1270, 420, 0.6)
    await clickHere()
    await click('Star', 0.6)
    await move(1400, 250, 0.5)
    await drag(-190, 130, 0.8)
    await spoken(1)
    await say(2)
    await point('Scenario', 0.5)
    await ev(
      `(() => { const e = document.querySelector('#sandbox-preset'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(e, 'collision'); e.dispatchEvent(new Event('change', { bubbles: true })) })()`,
    )
    await move(1500, 800, 0.8)
    await wait(6)
    await click('Close sandbox', 0.7)
  },
  async settings() {
    await click('Back to galaxy overview', 0.7)
    await say(0)
    await click('Settings', 0.8)
    await click(OTHER, 0.7)
    await wait(0.9)
    await click(OWN, 0.4)
    await say(1)
    await move(s.x, 560, 0.4)
    await wheel(9, 1.4)
    await point('Search: ', 0.6)
    await spoken(0.2)
    await key('Escape', 0.1, 'Esc')
    await say(2)
    await ui(false)
    await key('KeyH', 0.5)
    await spoken(0.6)
  },
  async outro() {
    await say(0)
    await wait(2.4)
    for (let i = 1; i <= 60; i++) {
      s.end = ease(i / 60)
      await frame()
    }
    await wait(4)
  },
}

/** Chuẩn bị trạng thái khi bỏ qua đoạn trước (không ghi hình). */
const prepare = {
  async galaxy() {
    await ev(
      `__cosmos.rig().setView({ scale: 'galaxy', mode: 'orbit', position: [0, 420, 640], target: [0, 0, 0] }, 0)`,
    )
  },
  async earth() {
    await ev(`(__cosmos.rig().focusSystemBody('sun', 7), true)`)
    await wait(6)
  },
  async location() {
    await ground(FUJI, 40, 60, 0)
    await load()
  },
  async exoplanets() {
    await ev(`__cosmos.rig().focusSystemBody('sun', 7)`)
    await wait(6)
  },
  async studio() {
    await ev(`__cosmos.rig().focusSystemBody('sun', 7)`)
    await wait(16)
  },
  async settings() {
    await ev(
      `__cosmos.rig().setView({ scale: 'galaxy', mode: 'orbit', position: [0, 420, 640], target: [0, 0, 0] }, 0)`,
    )
    await wait(2)
  },
}

async function start(id) {
  capture = { id, frame: 0, marks: [] }
  speechEnd = 0
  if (draft) return
  const file = join(dir, 'clips', `${id}.mp4`)
  const p = spawn(
    ffmpeg,
    [
      ...['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', `${FPS}`],
      ...['-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12'],
      ...['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'],
      ...['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', file],
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  capture.ffmpeg = p
  capture.closed = new Promise((ok, fail) =>
    p.on('close', (code) => (code ? fail(new Error(`ffmpeg ${code}`)) : ok())),
  )
}
async function stop(t0) {
  const { id, frame: frames, marks, ffmpeg: p, closed } = capture
  capture = null
  if (p) {
    p.stdin.end()
    await closed
  }
  clips[id] = { frames, marks }
  writeFileSync(join(dir, 'clips.json'), JSON.stringify(clips, null, 2))
  const took = (Date.now() - t0) / 1000
  console.log(
    `${id.padEnd(14)} ${(frames / FPS).toFixed(1)}s, ${((took * 1000) / frames).toFixed(0)} ms/frame`,
  )
}

let code = 0
try {
  for (const d of ['Page', 'Runtime', 'Network']) await send(`${d}.enable`)
  await send('Emulation.setDeviceMetricsOverride', {
    width: W,
    height: H,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await send('Browser.setPermission', {
    permission: { name: 'geolocation' },
    setting: 'granted',
    origin: new URL(url).origin,
  })
  await send('Emulation.setGeolocationOverride', FAKE)
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__videoLang = '${lang}'\n${readFileSync(new URL('./clock.js', import.meta.url), 'utf8')}`,
  })
  // Khung đo FPS chỉ có ở bản dev: thay bằng component rỗng để hình giống bản thật.
  await send('Fetch.enable', { patterns: [{ urlPattern: '*/r3f-perf.js*' }] })
  const open = async () => {
    await send('Page.navigate', { url })
    for (let i = 0; i < 120; i++) {
      await realSleep(250)
      if (await ev(`!!window.__cosmos && document.body.innerText.includes('CONTINUE WINDOWED')`))
        break
    }
    await realSleep(4000)
    await ev(
      `(__cosmos.settings({ quality: 'high', adaptiveQuality: false }), __cosmos.forceQuality(0), __clock.freeze())`,
    )
  }
  /** Vào thẳng: bỏ qua màn hình chào và phần giới thiệu. */
  const enter = async () => {
    await ev(
      `localStorage.setItem('cosmos-onboarding', '1'); localStorage.setItem('cosmos-facts-hint', '1')`,
    )
    await click(OWN, 0.1)
    await click('CONTINUE WINDOWED', 0.1)
    await wait(8)
  }
  await open()
  // Đi trước một lượt qua các vùng sẽ quay để ô bản đồ nằm sẵn trong bộ nhớ đệm của trình duyệt.
  if (!wanted || wanted.includes('earth') || wanted.includes('location')) {
    await enter()
    const sydney = { lat: FAKE.latitude, lon: FAKE.longitude }
    for (const [place, tilts] of [
      [FUJI, [0, 65]],
      [sydney, [35]],
    ])
      for (const range of [9000, 4000, 2000, 1000, 500, 250, 120, 60, 30, 20, 12])
        for (const tilt of range < 70 ? tilts : [0])
          for (const heading of tilt === 65 ? [0, 45, 90, -45, -90] : [0]) {
            await ground(place, range, tilt, 0, heading)
            await wait(0.2)
            await load(12_000)
          }
    await send('Page.navigate', { url: 'about:blank' })
    await send('Storage.clearDataForOrigin', {
      origin: new URL(url).origin,
      storageTypes: 'local_storage,indexeddb',
    })
    await open()
    s.x = 1180
    s.y = 620
    console.log('đã nạp trước ô bản đồ')
  }
  const ids = readScript(lang).map((s) => s.id)
  if (wanted && wanted[0] !== 'splash') await enter()
  let previous = null
  for (const id of ids) {
    if (wanted && !wanted.includes(id)) continue
    // Từ hệ hành tinh xa về Mặt Trời: cắt cảnh, không quay chuyến bay dài.
    const cut = previous === 'exoplanets'
    if (cut || (wanted && previous !== ids[ids.indexOf(id) - 1])) await prepare[id]?.()
    const t0 = Date.now()
    await start(id)
    try {
      await segments[id]()
    } catch (e) {
      code = 1
      console.log(`LỖI ${id}:`, e.message)
      const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })
      writeFileSync(join(dir, 'draft', `${id}-error.jpg`), Buffer.from(r.data, 'base64'))
    }
    await stop(t0)
    previous = id
  }
  console.log('console errors:', errors.length ? errors.slice(0, 5) : 'none')
} finally {
  await send('Browser.close').catch(() => {})
  chrome.kill()
}
process.exit(code)
