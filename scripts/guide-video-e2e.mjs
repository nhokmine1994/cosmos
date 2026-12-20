// Kiểm thử trình phát video hướng dẫn trên Chrome headless (DevTools Protocol). Chạy được với `npm run dev` và cả
// bản đã deploy. Cần Chrome thật (có H.264).
// node scripts/guide-video-e2e.mjs <chrome.exe> <thư mục profile tạm> <cổng debug> <url> [thư mục ảnh]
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
const PROBE = `(() => {
  window.__audios = []
  const A = window.Audio
  window.Audio = function (...a) { const el = new A(...a); window.__audios.push(el); return el }
})()`
await send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE })

const press = async ([x, y], mobile) => {
  if (mobile) {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    return
  }
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
    await send('Input.dispatchMouseEvent', {
      type,
      x,
      y,
      button: type === 'mouseMoved' ? 'none' : 'left',
      clickCount: type === 'mouseMoved' ? 0 : 1,
    })
}
const key = async (code, k, vk, modifiers = 0) => {
  const base = { code, key: k, windowsVirtualKeyCode: vk, modifiers }
  await send(
    'Input.dispatchKeyEvent',
    k === ' ' ? { type: 'keyDown', text: k, ...base } : { type: 'rawKeyDown', ...base },
  )
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base })
}
/** Cuộn tới phần tử rồi lấy tâm. */
const center = (expr) =>
  ev(
    `(() => { const e = ${expr}; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`,
  )
const byText = (t, root = 'document') =>
  `[...${root}.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(${J(t)}))`
const DIALOG = `document.querySelector('dialog[open]')`
const VIDEO = `document.querySelector('dialog[open] video')`
const nav = (label) => `document.querySelector('nav [aria-label=${J(label)}]')`
const click = async (expr, mobile) => press(await center(expr), mobile)
const media = () => requests.filter((u) => /\/video\/.*\.mp4/.test(u))
const state = () =>
  ev(`(() => { const v = ${VIDEO}, a = __audios.at(-1); return { open: !!${DIALOG}, src: v?.currentSrc.split('/').pop(),
    paused: v?.paused, t: v ? +v.currentTime.toFixed(2) : null, duration: v?.duration, muted: v?.muted, volume: v?.volume,
    audioBytes: v?.webkitAudioDecodedByteCount, w: v?.videoWidth, music: !!a && !a.paused, musicT: a ? +a.currentTime.toFixed(2) : null } })()`)

async function load() {
  navigating = true
  await send('Page.navigate', { url })
  await sleep(800)
  navigating = false
  await until(`!!${byText('CONTINUE WINDOWED')}`)
  await sleep(1200)
}
const enter = async (mobile) => {
  await click(byText('CONTINUE WINDOWED'), mobile)
  await until(`!!document.querySelector('nav')`)
  await sleep(500)
}

await size(1366, 640, false)
await load()
await ev(
  `localStorage.setItem('cosmos-onboarding', '1'); localStorage.setItem('cosmos-touch-help', '1'); localStorage.setItem('cosmos-facts-hint', '1')`,
)
await load()
await enter()
await sleep(2500)

// ---- Nút trong menu ----
for (const [w, h] of [
  [1366, 640],
  [1280, 593],
  [1600, 722],
  [1600, 761],
  [1920, 1080],
]) {
  await size(w, h, false)
  await sleep(400)
  const r = await ev(
    `(() => { const r = document.querySelector('nav').getBoundingClientRect(); return [r.top, r.bottom, innerHeight] })()`,
  )
  check(`toolbar vừa màn hình ${w}x${h}`, r[0] >= 0 && r[1] <= r[2], r)
}
await size(1366, 768, false)
await sleep(300)
let s = await state()
check('trước khi mở: nhạc nền đang phát, chưa tải video', s.music && !media().length, s)
await click(nav('Video hướng dẫn'))
await until(`!!${DIALOG}`)
await sleep(1500)
s = await state()
check(
  'mở trình phát: không tự phát, chưa tải video, nhạc nền dừng',
  s.open && s.paused && !media().length && !s.music,
  s,
)
check('báo trước độ dài và dung lượng', await ev(`${DIALOG}.textContent.includes('3:10 · 22 MB')`))
await shot('desktop-open')

await click(byText('Phát video', DIALOG))
await until(`${VIDEO}?.currentTime > 2`)
s = await state()
check(
  'bấm phát: bản tiếng Việt 720p chạy, có giải mã tiếng, không bị tắt tiếng',
  !s.paused &&
    s.src === 'guide-vi.mp4' &&
    s.w === 1280 &&
    s.audioBytes > 10000 &&
    !s.muted &&
    s.volume === 1,
  s,
)
check('đúng độ dài 3:10', Math.abs(s.duration - 190.4) < 0.5, s.duration)
await shot('desktop-playing')

// Phím bấm trong trình phát không lọt ra app.
await key('KeyH', 'h', 72)
await key('KeyV', 'v', 86)
await key('KeyG', 'g', 71)
await sleep(400)
check(
  'H, V, G không điều khiển app phía sau',
  await ev(
    `!!document.querySelector('nav') && !!${DIALOG} && document.querySelectorAll('[role=dialog]').length === 0`,
  ),
)
await key('Space', ' ', 32)
await sleep(300)
check('phím cách tạm dừng video', (await state()).paused)
for (let i = 0; i < 12; i++) await key('Tab', 'Tab', 9)
check(
  'Tab không chạy ra ngoài trình phát',
  await ev(
    `document.activeElement === document.body || ${DIALOG}.contains(document.activeElement)`,
  ),
)

// ---- Đổi bản ----
const before = media().length
await click(byText('English', DIALOG))
await sleep(1000)
s = await state()
check(
  'đổi sang tiếng Anh: chờ bấm, không tự tải',
  s.paused && s.t === 0 && media().length === before,
  s,
)
check('nhãn bản tiếng Anh', await ev(`${DIALOG}.textContent.includes('2:35 · 18 MB')`))
await click(byText('Phát video', DIALOG))
await until(`${VIDEO}?.currentTime > 1`)
s = await state()
check(
  'bản tiếng Anh chạy, có tiếng',
  !s.paused &&
    s.src === 'guide-en.mp4' &&
    s.audioBytes > 10000 &&
    Math.abs(s.duration - 155.4) < 0.5,
  s,
)
await ev(`${VIDEO}.currentTime = 140`)
await until(`${VIDEO}?.currentTime > 141 && !${VIDEO}.seeking`)
check('tua tới gần cuối vẫn phát', !(await state()).paused, (await state()).t)
await ev(`${VIDEO}.currentTime = ${VIDEO}.duration - 1`)
check('phát hết video', await until(`${VIDEO}.ended`, 8000))

// ---- Đóng ----
await click(`document.querySelector('[aria-label="Đóng video hướng dẫn"]')`)
await sleep(1200)
const s1 = await state()
check('đóng bằng nút ×: nhạc nền phát tiếp chỗ cũ', !s1.open && s1.music && s1.musicT > 1, s1)
await click(nav('Giới thiệu & nguồn ảnh'))
await sleep(1200)
await shot('about')
await click(byText('Video hướng dẫn', `document.querySelector('section[aria-label="Giới thiệu"]')`))
await sleep(500)
check('mở được từ bảng Giới thiệu', (await state()).open)
await key('Escape', 'Escape', 27)
await sleep(400)
check(
  'ESC chỉ đóng trình phát, bảng Giới thiệu còn nguyên',
  !(await state()).open &&
    (await ev(`!!document.querySelector('section[aria-label="Giới thiệu"]')`)),
)
await click(nav('Video hướng dẫn'))
await sleep(400)
await press([5, 5])
await sleep(400)
check('bấm ra ngoài thì đóng', !(await state()).open)

// ---- Mất mạng ----
await send('Network.setBlockedURLs', { urls: ['*.mp4'] })
await send('Network.setCacheDisabled', { cacheDisabled: true })
await click(nav('Video hướng dẫn'))
await sleep(300)
await click(byText('Phát video', DIALOG))
check(
  'tải hỏng: báo lỗi',
  await until(`${DIALOG}.textContent.includes('Không tải được video')`, 8000),
)
await send('Network.setBlockedURLs', { urls: [] })
await click(byText('Không tải được', DIALOG))
check('bấm thử lại: phát được', await until(`${VIDEO}?.currentTime > 0.5`))
await key('Escape', 'Escape', 27)
await sleep(300)
// Lỗi mạng ở trên là cố ý.
for (let i = errors.length - 1; i >= 0; i--)
  if (/ERR_BLOCKED_BY_CLIENT/.test(errors[i])) errors.splice(i, 1)

// ---- Điện thoại, tablet ----
for (const [w, h] of [
  [390, 844],
  [320, 568],
  [844, 390],
  [667, 375],
  [768, 1024],
]) {
  await size(w, h, true)
  await load()
  await enter(true)
  await sleep(500)
  await click(nav('Video hướng dẫn'), true)
  await sleep(600)
  const fit = await ev(`(() => {
    const d = ${DIALOG}; if (!d) return null
    const r = d.getBoundingClientRect(), v = ${VIDEO}.getBoundingClientRect()
    const small = [...d.querySelectorAll('button')].map((b) => b.getBoundingClientRect()).filter((b) => b.height < 40 || b.width < 40).length
    const cut = [...d.querySelectorAll('button, h2')].filter((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > r.right + 1).length
    return { box: [r.left, r.top, r.right, r.bottom].map(Math.round), video: [Math.round(v.width), Math.round(v.height)], small, cut, overflow: d.scrollHeight - d.clientHeight }
  })()`)
  check(
    `${w}x${h}: trình phát nằm gọn, nút đủ to`,
    !!fit &&
      fit.box[0] >= 0 &&
      fit.box[1] >= 0 &&
      fit.box[2] <= w &&
      fit.box[3] <= h &&
      !fit.small &&
      !fit.cut &&
      fit.overflow <= 1,
    fit,
  )
  await shot(`phone-${w}x${h}`)
  await click(byText('Phát video', DIALOG), true)
  check(`${w}x${h}: chạm để phát`, await until(`${VIDEO}?.currentTime > 1`))
  await shot(`phone-${w}x${h}-playing`)
  if (w === 390) {
    await size(844, 390, true)
    await sleep(700)
    check('xoay ngang giữa chừng: vẫn phát', !(await state()).paused, await state())
  }
  await click(`document.querySelector('[aria-label="Đóng video hướng dẫn"]')`, true)
  await sleep(300)
  check(`${w}x${h}: chạm để đóng`, !(await state()).open)
}

// ---- Giao diện tiếng Anh ----
await size(1366, 768, false)
await load()
await click(byText('English'))
await sleep(300)
await enter()
await click(nav('Guide video'))
await sleep(400)
await click(byText('Play video', DIALOG))
await until(`${VIDEO}?.currentTime > 0.5`)
check(
  'giao diện tiếng Anh: mặc định bản tiếng Anh',
  (await state()).src === 'guide-en.mp4',
  await state(),
)
await shot('desktop-en')

check('không có lỗi console', !errors.length, errors)
console.log(failed ? `${failed} FAILED` : 'ALL PASS')
await send('Browser.close')
proc.kill()
process.exit(failed ? 1 : 0)
