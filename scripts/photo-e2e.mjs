// Kiểm thử nút chụp ảnh trên Chrome headless (DevTools Protocol), với server `npm run dev` (cần
// window.__cosmos và nạp module nguồn). Ảnh app lưu ra nằm trong <thư mục profile>/photos.
// node scripts/photo-e2e.mjs <chrome.exe> <thư mục profile tạm> <cổng debug> <url> [thư mục ảnh]
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const [, , exe, profile, port, url, shots] = process.argv
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const errors = []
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

process.on('exit', () => proc.kill())
process.on('uncaughtException', (e) => {
  console.log('STOPPED', e.message, errors)
  process.exit(1)
})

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
const photos = resolve(profile, 'photos')
mkdirSync(photos, { recursive: true })
await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: photos })

const J = JSON.stringify
const shot = async (name) => {
  if (!shots) return
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })
  writeFileSync(`${shots}/${name}.jpg`, Buffer.from(r.result.data, 'base64'))
}
const size = (width, height, mobile, dpr = 1) =>
  Promise.all([
    send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile }),
    send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 }),
  ])
async function until(expr, ms = 20000) {
  for (let i = 0; i < ms / 200; i++) {
    if (await ev(expr)) return true
    await sleep(200)
  }
  return false
}

// Đếm tiếng chụp (nốt chính của chuông, 622 Hz) và ghi lại lần gọi chia sẻ; `__share.mode` quyết định nó trả lời thế nào.
const PROBE = `(() => {
  window.__chimes = 0
  const os = OscillatorNode.prototype.start
  OscillatorNode.prototype.start = function (...a) { if (Math.abs(this.frequency.value - 622.25) < 0.1) __chimes++; return os.apply(this, a) }
  window.__share = { mode: 'ok', files: [] }
  navigator.canShare = (d) => __share.mode !== 'missing' && !!d?.files?.length
  navigator.share = async (d) => {
    if (__share.mode !== 'ok') throw new DOMException('', __share.mode)
    const b = await createImageBitmap(d.files[0])
    __share.files.push({ name: d.files[0].name, type: d.files[0].type, w: b.width, h: b.height, active: navigator.userActivation.isActive })
  }
  window.__flashes = 0
  new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.matches?.('[data-photo-flash]')) __flashes++ })
    .observe(document, { childList: true, subtree: true })
})()`
await send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE })

const BUTTON = `document.querySelector('[data-photo-button]')`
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

/** Những gì đè lên nút chụp ảnh (không tính nhãn 3D). */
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
  check(`${name}: nút chụp ảnh không đè gì ở ${SIZES.length} cỡ màn hình`, !bad.length, bad)
}

const NAME = /^cosmos-\d{8}-\d{6}\.png$/
const files = () => readdirSync(photos).filter((f) => f.endsWith('.png'))
const key = async (code, k) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k })
}
/** Chụp, đợi file tải xong, trả về tên và kích thước PNG. */
async function shoot(name, press = () => key('KeyP', 'p')) {
  const before = new Set(files())
  await press()
  for (let i = 0; i < 75; i++) {
    await sleep(200)
    const f = files().find((x) => !before.has(x))
    if (!f) continue
    const b = readFileSync(`${photos}/${f}`)
    // Tên theo giây: chờ qua giây khác để hai ảnh không trùng tên.
    await sleep(900)
    if (shots) writeFileSync(`${shots}/photo-${name}.png`, b)
    return { f, w: b.readUInt32BE(16), h: b.readUInt32BE(20), kb: Math.round(b.length / 1024) }
  }
  return null
}
const canvasSize = () =>
  ev(`(() => { const c = __cosmos.get().gl.domElement; return [c.width, c.height] })()`)
const ok = (p, w, h) => !!p && NAME.test(p.f) && p.w === w && p.h === h && p.kb > 20
const DONE = `localStorage.setItem('cosmos-onboarding', '1'); localStorage.setItem('cosmos-touch-help', '1'); localStorage.setItem('cosmos-facts-hint', '1')`
const GROUND = `window.__cosmos.rig().setView({ scale: 'system', anchor: 'earth', position: [0, 0, 0.001], target: [0, 0, 0], surface: { lat: 46.5, lon: 8, range: 0.004, heading: 0, tilt: 55 } }, 0)`

// ---- Máy tính ----
await size(1920, 1080, false)
await load()
await ev(DONE)
await fits('splash')
await size(1920, 1080, false)
await enter()
await sleep(4000)
await ev(`window.__cosmos.forceQuality(0)`)
await sleep(500)
check(
  'không bật preserveDrawingBuffer',
  await ev(`__cosmos.get().gl.getContext().getContextAttributes().preserveDrawingBuffer === false`),
)
const live = await canvasSize()
const c0 = await ev(`[__chimes, __flashes]`)
let p = await shoot('galaxy', async () => mouse(await center(BUTTON)))
check('thiên hà, bấm nút: PNG gấp đôi màn hình', ok(p, 3840, 2160), p)
const c1 = await ev(`[__chimes, __flashes]`)
check('có tiếng chụp và nháy một lần', c1[0] === c0[0] + 1 && c1[1] === c0[1] + 1, [c0, c1])
check('chụp xong canvas trở lại cỡ cũ', J(await canvasSize()) === J(live), live)
check('nháy tự hết', !(await ev(`!!document.querySelector('[data-photo-flash]')`)))
await shot('after-galaxy')

await ev(`window.__cosmos.forceQuality(2)`)
await sleep(800)
p = await shoot('galaxy-weak')
check('máy đang quá tải: vẫn đúng độ phân giải màn hình', ok(p, 1920, 1080), p)
await ev(`window.__cosmos.forceQuality(0)`)
await ev(`window.__cosmos.settings({ quality: 'high' })`)
await sleep(1500)
p = await shoot('galaxy-high')
check('chất lượng Cao (bloom)', ok(p, 3840, 2160), p)

await focusAny('sun')
await sleep(9000)
await ev(
  `window.__cosmos.rig().setView({ scale: 'system', anchor: 'sun', position: [0, 18, 34], target: [0, 0, 0] }, 0)`,
)
await sleep(1500)
await shot('screen-system')
p = await shoot('system')
check('Hệ Mặt Trời', ok(p, 3840, 2160), p)
await focusAny('saturn')
await sleep(9000)
await shot('screen-saturn')
p = await shoot('saturn')
check('Sao Thổ', ok(p, 3840, 2160), p)
await fits('system')
await size(1920, 1080, false)

await ui({ openPanel: 'create' })
await sleep(800)
await shot('screen-studio')
p = await shoot('studio', async () => mouse(await center(BUTTON)))
check('Creation Studio đang mở', ok(p, 3840, 2160), p)
await fits('studio')
await size(1920, 1080, false)

await ui({ openPanel: 'sandbox' })
await sleep(4000)
await shot('screen-sandbox')
p = await shoot('sandbox', async () => mouse(await center(BUTTON)))
check('hộp cát: chụp hộp cát, không phải cảnh 3D phía sau', ok(p, 1920, 1080), p)
await fits('sandbox')
await size(1920, 1080, false)
for (const panel of ['settings', 'search']) {
  await ui({ openPanel: panel })
  await fits(panel)
}
await ui({ openPanel: null, factsOpen: true })
await fits('facts')
await ui({ factsOpen: false })
await size(1920, 1080, false)

await ev(GROUND)
await until(
  `(() => { const s = __cosmos.surface(); return s.showsImagery && !s.loading })()`,
  40000,
)
await sleep(1500)
await shot('screen-ground')
p = await shoot('ground')
check('mặt đất: ảnh vệ tinh vào được ảnh chụp (CORS)', ok(p, 3840, 2160) && p.kb > 1000, p)
// Chụp dồn ở cảnh nặng nhất: không mất WebGL, không sập trang; đo thời gian màn hình bị giữ lại.
const blocked = []
for (let i = 0; i < 15; i++) {
  blocked.push(
    await ev(
      `(() => { const t = performance.now(); ${BUTTON}.click(); return Math.round(performance.now() - t) })()`,
    ),
  )
  await sleep(1300)
}
check(
  'chụp dồn 15 lần: không mất WebGL',
  await ev(`!__cosmos.get().gl.getContext().isContextLost() && !!document.querySelector('nav')`),
  { 'ms mỗi lần': blocked, quality: await ev(`__cosmos.quality()`) },
)
await fits('ground')
await size(1920, 1080, false)
await ui({ uiHidden: true })
await sleep(300)
p = await shoot('hidden-ui')
check(
  'ẩn giao diện: nút ẩn theo, phím P vẫn chụp',
  (await ev(`!${BUTTON}`)) && ok(p, 3840, 2160),
  p,
)
await ui({ uiHidden: false })

// Cinematic: chụp không làm ngắt hành trình.
await call('/src/stores/useCinematicStore.ts', `m.useCinematicStore.getState().toggle()`)
await sleep(2500)
p = await shoot('cinematic', async () => mouse(await center(BUTTON)))
check(
  'Cinematic: chụp được, hành trình chạy tiếp',
  ok(p, 3840, 2160) &&
    (await ev(
      `import('/src/stores/useCinematicStore.ts').then((m) => m.useCinematicStore.getState().active)`,
    )),
  p,
)
await fits('cinematic')
await call('/src/stores/useCinematicStore.ts', `m.useCinematicStore.getState().stop()`)
await size(1920, 1080, false)
await call('/src/app/onboarding.ts', `m.replayOnboarding()`)
for (let i = 0; i < 5; i++) await call('/src/app/onboarding.ts', `m.goToOnboardingStep(${i})`)
await sleep(800)
await fits('onboarding')
await call('/src/app/onboarding.ts', `m.endOnboarding()`)
await size(1920, 1080, false)

// Phím tắt
await ev(`window.__cosmos.settings({ keyBindings: { photo: 'KeyO' } })`)
let n = files().length
await key('KeyP', 'p')
await sleep(2500)
const oldKey = files().length
p = await shoot('rebind', () => key('KeyO', 'o'))
check('đổi phím tắt: phím mới chụp, phím cũ thôi', oldKey === n && !!p, p)
await ev(`window.__cosmos.settings({ keyBindings: {} })`)
await ui({ openPanel: 'search' })
await sleep(400)
await ev(`document.querySelector('input').focus()`)
n = files().length
await key('KeyP', 'p')
await sleep(2500)
check('đang gõ chữ P trong ô tìm kiếm thì không chụp', files().length === n)
await ui({ openPanel: 'settings' })
await sleep(500)
check(
  'có trong bảng đổi phím tắt',
  await ev(
    `[...document.querySelectorAll('section, [role=region], div')].some((e) => e.textContent.includes('Chụp ảnh'))`,
  ),
)
await ui({ openPanel: null })
await ev(`window.__cosmos.settings({ language: 'en' })`)
await sleep(500)
check('nhãn tiếng Anh', (await ev(`${BUTTON}.getAttribute('aria-label')`)) === 'Take a photo')
await ev(`window.__cosmos.settings({ language: 'vi' })`)

// ---- Điện thoại ----
for (const [name, w, h] of [
  ['dọc', 390, 844],
  ['ngang', 844, 390],
]) {
  await size(w, h, true, 3)
  await load()
  await enter(tap)
  await sleep(3500)
  const before = files().length
  await tap(await center(BUTTON))
  await until(`__share.files.length === 1`, 15000)
  const s = await ev(`__share.files`)
  check(
    `điện thoại ${name}: mở bảng chia sẻ với đúng một ảnh PNG đủ nét`,
    s.length === 1 &&
      NAME.test(s[0].name) &&
      s[0].type === 'image/png' &&
      s[0].w === w * 3 &&
      s[0].h === h * 3 &&
      s[0].active &&
      files().length === before,
    s,
  )
  await ev(`__share.mode = 'AbortError'`)
  await tap(await center(BUTTON))
  await sleep(3000)
  check(
    `điện thoại ${name}: đóng bảng chia sẻ thì không tải, không báo lỗi`,
    files().length === before &&
      !(await ev(`document.body.textContent.includes('Chưa chụp được ảnh')`)),
  )
  for (const mode of ['NotAllowedError', 'missing']) {
    await ev(`__share.mode = ${J(mode)}`)
    p = await shoot(`phone-${w}-${mode}`, async () => tap(await center(BUTTON)))
    check(`điện thoại ${name}: chia sẻ ${mode} thì tải về`, ok(p, w * 3, h * 3), p)
  }
  await ev(GROUND)
  await until(
    `(() => { const s = __cosmos.surface(); return s.showsImagery && !s.loading })()`,
    40000,
  )
  p = await shoot(`phone-${w}-ground`, async () => tap(await center(BUTTON)))
  check(`điện thoại ${name}: mặt đất`, ok(p, w * 3, h * 3), p)
  await shot(`screen-phone-${w}-ground`)
}

check('không lỗi console', errors.length === 0, errors.slice(0, 5))
console.log(failed ? `${failed} FAILED` : 'ALL PASS')
ws.close()
proc.kill()
process.exit(failed ? 1 : 0)
