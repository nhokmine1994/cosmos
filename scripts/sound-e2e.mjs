// Kiểm thử âm thanh (nhạc nền, tiếng chọn, tiếng bay) trên Chrome headless (DevTools Protocol), với server `npm run dev`
// (cần window.__cosmos và nạp module nguồn).
// node scripts/sound-e2e.mjs <chrome.exe> <thư mục profile tạm> <cổng debug> <url> [thư mục ảnh]
import { spawn } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

const [, , exe, profile, port, url, shots] = process.argv
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const errors = []
/** Mọi địa chỉ app gọi tới. */
const requests = []
/** Script đang tự mở trang. */
let navigating = false
let failed = 0
function check(name, ok, detail = '') {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`, detail === '' ? '' : JSON.stringify(detail))
}

rmSync(profile, { recursive: true, force: true })
if (shots) mkdirSync(shots, { recursive: true })
const proc = spawn(
  exe,
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--window-size=1920,1080',
    // Đúng luật của trình duyệt thật: chưa thao tác thì không được phát.
    '--autoplay-policy=document-user-activation-required',
    '--mute-audio',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ],
  { stdio: 'ignore' },
)

let page
for (let i = 0; i < 60 && !page; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
    page = list.find((t) => t.type === 'page')
  } catch {}
  if (!page) await sleep(250)
}
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r, { once: true }))
let id = 0
const pending = new Map()
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id) {
    pending.get(m.id)?.(m)
    pending.delete(m.id)
  }
  // Tải lại / sập ngoài ý muốn: ghi lại để biết vì sao một bước hỏng.
  if (/^(Page\.frameStartedNavigating|Inspector\.)/.test(m.method ?? '') && !navigating)
    errors.push(`unexpected ${m.method} ${JSON.stringify(m.params)}`)
  if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url)
  if (m.method === 'Runtime.exceptionThrown')
    errors.push('exception: ' + m.params.exceptionDetails.exception?.description)
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
    errors.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description).join(' '))
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
    errors.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url ?? ''))
})
const send = (method, params = {}) =>
  new Promise((r) => {
    pending.set(++id, r)
    ws.send(JSON.stringify({ id, method, params }))
  })
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.result?.exceptionDetails)
    throw new Error(expression + '\n' + r.result.exceptionDetails.exception?.description)
  return r.result?.result?.value
}
await send('Page.enable')
await send('Runtime.enable')
await send('Log.enable')
await send('Inspector.enable')
await send('Network.enable')

const J = JSON.stringify
const shot = async (name) => {
  if (!shots) return
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })
  writeFileSync(`${shots}/${name}.jpg`, Buffer.from(r.result.data, 'base64'))
}
const size = (width, height, mobile) =>
  Promise.all([
    send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }),
    send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 }),
  ])
async function until(expr, ms = 20000) {
  for (let i = 0; i < ms / 200; i++) {
    if (await ev(expr)) return true
    await sleep(200)
  }
  return false
}
// Ghi lại những gì app đưa ra loa: thẻ <audio>, số lần bật nguồn âm, mức RMS ở đầu ra.
const PROBE = `(() => {
  const probe = (window.__probe = { audios: [], winds: 0, tones: 0, an: null })
  const A = window.Audio
  window.Audio = function (...a) { const el = new A(...a); probe.audios.push(el); return el }
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (to, ...r) {
    if (to === this.context.destination && this.context instanceof AudioContext) {
      probe.an ??= new AnalyserNode(this.context, { fftSize: 32768 })
      connect.call(this, probe.an)
    }
    return connect.call(this, to, ...r)
  }
  const bs = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...a) { probe.winds++; return bs.apply(this, a) }
  const os = OscillatorNode.prototype.start
  OscillatorNode.prototype.start = function (...a) { probe.tones++; return os.apply(this, a) }
  probe.db = () => {
    if (!probe.an) return -200
    const d = new Float32Array(probe.an.fftSize)
    probe.an.getFloatTimeDomainData(d)
    return Math.round(10 * Math.log10(d.reduce((s, v) => s + v * v, 0) / d.length + 1e-20))
  }
})()`
await send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE })

const BUTTON = `document.querySelector('[data-music-toggle]')`
const music = () =>
  ev(`(() => { const a = __probe.audios.at(-1); return { on: ${BUTTON}?.getAttribute('aria-label') ?? null,
    n: __probe.audios.length, playing: !!a && !a.paused, t: a ? +a.currentTime.toFixed(2) : null, loop: a?.loop, src: a?.src.split('/').pop() } })()`)
const sounds = () => ev(`({ winds: __probe.winds, tones: __probe.tones, db: __probe.db() })`)
const downloads = () => requests.filter((u) => /\/audio\/ambient/.test(u)).length
const mouse = async ([x, y]) => {
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
    await send('Input.dispatchMouseEvent', {
      type,
      x,
      y,
      button: type === 'mouseMoved' ? 'none' : 'left',
      clickCount: type === 'mouseMoved' ? 0 : 1,
    })
}
const touch = (type, points) =>
  send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y]) => ({ x, y })) })
const tap = async (at) => {
  await touch('touchStart', [at])
  await touch('touchEnd', [])
}
const center = (expr) =>
  ev(
    `(() => { const r = ${expr}.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`,
  )
const byText = (t) =>
  `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${J(t)})`
const call = (file, code) => ev(`import(${J(file)}).then((m) => { ${code} })`)
const ui = (patch) => call('/src/stores/useUiStore.ts', `m.useUiStore.setState(${J(patch)})`)
const focusAny = (id) => call('/src/app/navigation.ts', `m.focusAny(${J(id)})`)
const flying = () =>
  ev(
    `new Promise((r) => { let n = 0; import('/src/engine/camera/index.ts').then((m) => { const off = m.onFlightFrame((f) => { if (f) n++ }); setTimeout(() => { off(); r(n > 0) }, 250) }) })`,
  )
async function load() {
  navigating = true
  await send('Page.navigate', { url })
  await sleep(500)
  navigating = false
  await until(`document.readyState === 'complete' && !!window.__cosmos`)
  await until(`!!${byText('CONTINUE WINDOWED')}`)
  await sleep(1200)
}
const enter = async (press = mouse) => {
  await press(await center(byText('CONTINUE WINDOWED')))
  await until(`!!document.querySelector('nav')`)
  await sleep(500)
}

/** Những gì đè lên nút nhạc (không tính nhãn 3D). */
const overlaps = () =>
  ev(`(() => {
    const b = ${BUTTON}
    if (!b) return { missing: true, hit: ['missing'] }
    const a = b.getBoundingClientRect()
    const sandbox = document.querySelector('[role=dialog].inset-0')
    const hit = []
    for (const e of document.querySelectorAll('button, nav, section, [role=region], [role=radiogroup], a, input, [role=status], [role=toolbar], p, h1, h2')) {
      if (b === e || b.contains(e) || e.contains(b) || !e.checkVisibility({ opacityProperty: true })) continue
      if (e.closest('canvas, [data-visible]') || (sandbox && !sandbox.contains(e))) continue
      const full = e.getBoundingClientRect()
      const r = { left: full.left, top: full.top, right: full.right, bottom: full.bottom, width: full.width }
      // Phần cuộn khuất trong bảng không tính là đè lên.
      for (let p = e.parentElement; p; p = p.parentElement)
        if (getComputedStyle(p).overflowY !== 'visible') {
          const c = p.getBoundingClientRect()
          r.top = Math.max(r.top, c.top)
          r.bottom = Math.min(r.bottom, c.bottom)
        }
      if (r.width && r.bottom > r.top && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top)
        hit.push(e.tagName + ':' + (e.getAttribute('aria-label') ?? e.textContent).slice(0, 40))
    }
    const top = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2)
    return { hit, onTop: b.contains(top), inside: a.left >= 0 && a.top >= 0 && a.right <= innerWidth && a.bottom <= innerHeight, size: Math.min(a.width, a.height) }
  })()`)
const SIZES = [
  [390, 844, true],
  [360, 640, true],
  [844, 390, true],
  [667, 375, true],
  [768, 1024, true],
  [1024, 700, true],
  [1366, 640, false],
  [1920, 1080, false],
]
async function fits(name) {
  const bad = []
  for (const [w, h, mobile] of SIZES) {
    await size(w, h, mobile)
    await sleep(650)
    const o = await overlaps()
    if (o.hit.length || !o.onTop || !o.inside || o.size < 44) bad.push([`${w}x${h}`, o])
    await shot(`${name}-${w}`)
  }
  check(`${name}: nút nhạc không đè gì ở ${SIZES.length} cỡ màn hình`, !bad.length, bad)
}

// ---- Nhạc nền ----
await size(1920, 1080, false)
await load()
await ev(
  `localStorage.setItem('cosmos-onboarding', '1'); localStorage.setItem('cosmos-touch-help', '1'); localStorage.setItem('cosmos-facts-hint', '1')`,
)
check(
  'trước khi bấm: chưa tải, chưa phát',
  downloads() === 0 && (await music()).n === 0,
  await music(),
)
await fits('splash')
await size(1920, 1080, false)
await sleep(300)

// Bấm tắt ngay từ màn hình chào: không tải nhạc.
await mouse(await center(BUTTON))
await sleep(300)
await enter()
await sleep(1500)
let m = await music()
check(
  'tắt ngay ở màn hình chào: không tải, không phát',
  downloads() === 0 && m.n === 0 && m.on === 'Bật nhạc nền',
  m,
)
await load()
m = await music()
check('tải lại trang: nhớ là đang tắt', m.on === 'Bật nhạc nền', m)
await enter()
await sleep(800)
check('đang tắt thì vào app vẫn im', !(await music()).playing && downloads() === 0)

await mouse(await center(BUTTON))
await sleep(4500)
m = await music()
const quiet = (await sounds()).db
check(
  'bấm bật: phát, có lặp, bản Opus',
  m.playing && m.loop && m.t > 2 && m.src === 'ambient.ogg' && m.on === 'Tắt nhạc nền',
  m,
)
await sleep(6000)
const level = (await sounds()).db
check('nhạc rất nhỏ nhưng có tiếng ra', level > -60 && level < -33, { at4s: quiet, at10s: level })
await mouse(await center(BUTTON))
await sleep(1700)
const off = await music()
check('bấm tắt: dừng hẳn', !off.playing && (await sounds()).db < -90, {
  ...off,
  db: (await sounds()).db,
})
await mouse(await center(BUTTON))
await sleep(1000)
m = await music()
check('bấm bật lại: phát từ đầu', m.playing && m.t < 1.5 && off.t > 8, {
  before: off.t,
  after: m.t,
})
for (let i = 0; i < 4; i++) await mouse(await center(BUTTON))
await sleep(1000)
m = await music()
check('bấm nhanh nhiều lần: vẫn đúng trạng thái', m.playing && m.on === 'Tắt nhạc nền', m)
await ev(`__probe.audios.at(-1).currentTime = __probe.audios.at(-1).duration - 1.5`)
await sleep(3500)
m = await music()
check('hết bài thì lặp lại', m.playing && m.t < 5, m)
await ev(
  `Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hidden }); window.__hidden = true; document.dispatchEvent(new Event('visibilitychange'))`,
)
await sleep(200)
const hid = await music()
await ev(`window.__hidden = false; document.dispatchEvent(new Event('visibilitychange'))`)
await sleep(600)
m = await music()
check('ẩn tab thì tạm dừng, quay lại phát tiếp', !hid.playing && m.playing && m.t >= hid.t, {
  hid: hid.t,
  back: m.t,
})
await load()
await enter()
await sleep(1500)
m = await music()
check(
  'tải lại trang: nhớ là đang bật, phát sau cú bấm đầu',
  m.playing && m.on === 'Tắt nhạc nền',
  m,
)
await ev(`window.__cosmos.settings({ language: 'en' })`)
await sleep(500)
const before = m.t
m = await music()
check(
  'tiếng Anh; đổi ngôn ngữ không ngắt nhạc',
  m.on === 'Turn music off' && m.n === 1 && m.t > before,
  m,
)
await ev(`window.__cosmos.settings({ language: 'vi' })`)
await sleep(300)

// ---- Hiệu ứng (tắt nhạc để đo riêng) ----
await mouse(await center(BUTTON))
await focusAny('earth')
await sleep(1000)
await until(
  `import('/src/stores/useAppStore.ts').then((m) => m.useAppStore.getState().viewMode === 'solar-system')`,
)
for (let i = 0; i < 40 && (await flying()); i++) await sleep(200)
await sleep(6000)
check('đứng yên: im lặng', (await sounds()).db < -90, await sounds())
let s0 = await sounds()
await call('/src/features/objects/index.ts', `m.selectObject('mars')`)
const curve = []
for (let i = 0; i < 7; i++) {
  await sleep(500)
  curve.push((await sounds()).db)
}
let s1 = await sounds()
check(
  'chọn hành tinh: có tiếng, không kèm tiếng bay',
  s1.tones > s0.tones && s1.winds === s0.winds && curve[1] > -50,
  curve,
)
await call('/src/features/objects/index.ts', `m.selectObject('mars')`)
await call('/src/features/objects/index.ts', `m.selectObject(null)`)
check('chọn lại đúng thiên thể đó / bỏ chọn: không kêu', (await sounds()).tones === s1.tones)
await sleep(2500)

s0 = await sounds()
await focusAny('neptune')
const during = []
let t0 = Date.now()
while (Date.now() - t0 < 15000 && (await flying())) during.push((await sounds()).db)
const seconds = (Date.now() - t0) / 1000
const atEnd = (await sounds()).db
await sleep(6000)
s1 = await sounds()
check(
  'bay tới: một tiếng liền suốt chuyến bay rồi tan',
  s1.winds === s0.winds + 1 && during.length > 2 && atEnd > -60 && s1.db < -75,
  { seconds, during, atEnd, after6s: s1.db },
)
check('tiếng bay thật nhẹ', Math.max(...during.slice(4)) < -30, Math.max(...during.slice(4)))

s0 = await sounds()
await focusAny('exo-trappist-1')
await sleep(600)
t0 = Date.now()
while (Date.now() - t0 < 30000 && (await flying())) await sleep(100)
check(
  'bay sang hệ khác (nhiều chặng): vẫn một tiếng liền',
  (await sounds()).winds === s0.winds + 1,
  { winds: (await sounds()).winds - s0.winds, seconds: (Date.now() - t0) / 1000 },
)

await sleep(1000)
await focusAny('saturn')
await sleep(1500)
await ui({ openPanel: 'sandbox' })
await sleep(7000)
check(
  'mở hộp cát giữa chuyến bay: tiếng bay tự tắt',
  (await sounds()).db < -75,
  (await sounds()).db,
)
await ui({ openPanel: null })
for (let i = 0; i < 60 && (await flying()); i++) await sleep(200)
await sleep(5000)
s0 = await sounds()
await ev(`window.__cosmos.settings({ reducedMotion: true })`)
await focusAny('jupiter')
await sleep(1200)
check('giảm chuyển động (tới ngay): không có tiếng bay', (await sounds()).winds === s0.winds)
await ev(`window.__cosmos.settings({ reducedMotion: false })`)

// ---- Vị trí nút ----
await focusAny('saturn')
await sleep(6000)
await fits('system')
await size(1920, 1080, false)
await ui({ openPanel: 'settings' })
await fits('settings')
await ui({ openPanel: 'search' })
await fits('search')
await ui({ openPanel: 'sandbox' })
await fits('sandbox')
await ui({ openPanel: null, factsOpen: true })
await fits('facts')
await ui({ factsOpen: false })
await call('/src/stores/useCinematicStore.ts', `m.useCinematicStore.getState().toggle()`)
await sleep(500)
await fits('cinematic')
await call('/src/stores/useCinematicStore.ts', `m.useCinematicStore.getState().stop()`)
await call('/src/app/onboarding.ts', `m.replayOnboarding()`)
for (let i = 0; i < 5; i++) await call('/src/app/onboarding.ts', `m.goToOnboardingStep(${i})`)
await sleep(800)
await fits('onboarding')
await call('/src/app/onboarding.ts', `m.endOnboarding()`)
await size(1920, 1080, false)
await ev(
  `window.__cosmos.rig().setView({ scale: 'system', anchor: 'earth', position: [0, 0, 0.001], target: [0, 0, 0], surface: { lat: 21, lon: 105.8, range: 0.004, heading: 0, tilt: 30 } }, 0)`,
)
await sleep(5000)
await fits('ground')
await ui({ uiHidden: true })
await sleep(300)
check('phím H ẩn giao diện thì ẩn cả nút nhạc', (await music()).on === null)
await ui({ uiHidden: false })

// ---- Điện thoại: mở app và dùng nút bằng ngón tay ----
for (const [name, w, h] of [
  ['dọc', 390, 844],
  ['ngang', 844, 390],
]) {
  await ev(`localStorage.removeItem('cosmos-music')`)
  await size(w, h, true)
  await load()
  const silent = (await music()).n === 0
  await enter(tap)
  await sleep(2500)
  const a = await music()
  await tap(await center(BUTTON))
  await sleep(900)
  const b = await music()
  await tap(await center(BUTTON))
  await sleep(900)
  const c = await music()
  check(
    `điện thoại ${name}: chạm vào app thì phát; chạm nút tắt, bật lại từ đầu`,
    silent && a.playing && a.t > 1 && !b.playing && c.playing && c.t < 1.5,
    { a: a.t, b: b.playing, c: c.t },
  )
  await focusAny('jupiter')
  await sleep(9000)
  const pos = () => ev(`window.__cosmos.rig().getView().position`)
  const moved = (p, q) => Math.hypot(...p.map((v, i) => v - q[i])) / Math.hypot(...p)
  const p0 = await pos()
  await touch('touchStart', [[w * 0.4, h * 0.6]])
  for (let i = 1; i <= 8; i++) await touch('touchMove', [[w * 0.4 + i * 10, h * 0.6]])
  await touch('touchEnd', [])
  await sleep(600)
  const p1 = await pos()
  check(
    `điện thoại ${name}: vuốt vẫn xoay cảnh, nhạc không đổi`,
    moved(p0, p1) > 0.05 && (await music()).playing,
    +moved(p0, p1).toFixed(3),
  )
}

check('không lỗi console', errors.length === 0, errors.slice(0, 5))
console.log(failed ? `${failed} FAILED` : 'ALL PASS')
ws.close()
proc.kill()
process.exit(failed ? 1 : 0)
