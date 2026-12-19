// Kiểm thử hệ hành tinh xa trên Chrome headless (DevTools Protocol), với server `npm run dev`
// (cần window.__cosmos và nạp module nguồn).
// node scripts/exoplanets-e2e.mjs <chrome.exe> <thư mục profile tạm> <cổng debug> <url> [thư mục ảnh]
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
const view = () => ev(`window.__cosmos.rig().getView()`)
const click = (t) =>
  ev(
    `(() => { const b = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${J(t)} || b.getAttribute('aria-label')?.startsWith(${J(t)})); b?.click(); return !!b })()`,
  )
const shot = async (name) => {
  if (!shots) return
  const r = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`${shots}/${name}.png`, Buffer.from(r.result.data, 'base64'))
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
async function open() {
  navigating = true
  await send('Page.navigate', { url })
  await sleep(500)
  navigating = false
  await until(`document.readyState === 'complete' && !!window.__cosmos`)
  await ev(
    `localStorage.setItem('cosmos-onboarding', '1'); localStorage.setItem('cosmos-touch-help', '1')`,
  )
  await sleep(1200)
  await click('CONTINUE WINDOWED')
  await until(`!!document.querySelector('nav')`)
  await sleep(500)
}
/**
 * Chờ camera thật tới hệ `host` và đứng yên quanh `anchor`. Không chỉ dựa vào getView: khi đang bay
 * nó đã trả về điểm đến.
 */
async function settled(host, anchor = host, ms = 30000) {
  let still = 0
  for (let i = 0; i < ms / 200; i++) {
    const off = await ev(`(() => {
      const v = window.__cosmos.rig().getView()
      const { viewpoint: p, navigator: n } = window.__cosmos.system()
      if (v.scale !== 'system' || (v.host ?? 'sun') !== ${J(host)} || v.anchor !== ${J(anchor)}) return 1
      const a = p.position.clone().set(0, 0, 0)
      if (n.hostId() !== ${J(host)} || !n.bodyPosition(${J(anchor)}, a)) return 1
      const real = p.position.clone().sub(a)
      const goal = a.clone().set(...v.position)
      return real.distanceTo(goal) / goal.length()
    })()`)
    still = off < 0.02 ? still + 1 : 0
    if (still >= 5) return true
    await sleep(200)
  }
  return false
}
const inspector = () =>
  ev(
    `document.querySelector('section[aria-label^="Thông tin"], section[aria-label^="Details"]')?.innerText ?? ''`,
  )
/** Phần quỹ đạo lớn nhất lọt ra ngoài khung hình (|toạ độ màn hình| tối đa, 1 = mép). */
const orbitExtent = (key) =>
  ev(`(async () => {
    const { EXO_SYSTEMS } = await import('/src/features/exoplanets/model.ts')
    const { eclipticToScene } = await import('/src/features/solar-system/ephemeris/frames.ts')
    const s = EXO_SYSTEMS.find((s) => s.key === ${J(key)})
    const c = window.__cosmos.get().camera.clone()
    const vp = window.__cosmos.system().viewpoint
    c.position.copy(vp.position); c.quaternion.copy(vp.quaternion); c.near = 1e-7; c.far = 1e7
    c.updateProjectionMatrix(); c.updateMatrixWorld(true)
    const V = c.position.constructor
    const r = Math.max(...s.planets.map((p) => p.aAu * (1 + (p.e ?? 0))))
    let max = 0
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2
      const v = new V(...eclipticToScene([r * Math.cos(a), r * Math.sin(a), 0])).project(c)
      max = Math.max(max, Math.abs(v.x), Math.abs(v.y))
    }
    return max
  })()`)
const visibleLabels = () =>
  ev(`[...document.querySelectorAll('span[data-visible="true"]')].map((e) => e.textContent)`)

await size(1920, 1080, false)
await open()

// 1–2. Danh sách và vào từng hệ.
await click('Hệ hành tinh xa')
await until(`document.querySelectorAll('section[aria-label="Hệ hành tinh xa"] li').length > 0`)
const names = await ev(
  `[...document.querySelectorAll('section[aria-label="Hệ hành tinh xa"] li span span:first-child')].map((e) => e.textContent)`,
)
check(
  'danh sách có 15 hệ, ghi rõ minh hoạ',
  names.length === 15 &&
    (await ev(
      `document.querySelector('section[aria-label="Hệ hành tinh xa"]').innerText.includes('minh hoạ')`,
    )),
  names,
)
await shot('panel')
await click('Đóng Hệ hành tinh xa')
const systems = await ev(
  `import('/src/features/exoplanets/model.ts').then((m) => m.EXO_SYSTEMS.map((s) => ({ id: s.id, key: s.key, name: s.name, planets: s.planets.map((p) => ({ id: p.id, name: p.name })) })))`,
)
for (const s of systems) {
  await click('Hệ hành tinh xa')
  await sleep(250)
  await ev(
    `[...document.querySelectorAll('section[aria-label="Hệ hành tinh xa"] li button')].find((b) => b.querySelector('span span').textContent === ${J(s.name)}).click()`,
  )
  const ok = await settled(s.id)
  await sleep(900)
  const extent = await orbitExtent(s.key)
  const labels = await visibleLabels()
  const text = await inspector()
  const doubled = labels.length !== new Set(labels).size
  const shown = s.planets.filter((p) => labels.includes(p.name)).length
  check(
    `vào hệ ${s.name}`,
    ok &&
      !doubled &&
      extent < 1 &&
      extent > 0.25 &&
      shown >= 1 &&
      text.includes('minh hoạ') &&
      text.startsWith(s.name),
    { ok, extent: +extent.toFixed(2), labels: `${shown}/${s.planets.length}` },
  )
  await shot(`system-${s.key}`)
}

// Từng loại hành tinh ở gần; thang thật.
for (const id of [
  'exo-trappist-1-e',
  'exo-hd-189733-b',
  'exo-55-cnc-e',
  'exo-k2-18-b',
  'exo-hr-8799-e',
]) {
  const s = systems.find((x) => x.planets.some((p) => p.id === id))
  await ev(`import('/src/app/navigation.ts').then((m) => m.focusAny(${J(id)}))`)
  const ok = await settled(s.id, id)
  await sleep(1500)
  const text = await inspector()
  check(
    `tới sát ${id}`,
    ok && /minh hoạ/.test(text) && /Quan sát/i.test(text),
    text.split('\n').slice(0, 2),
  )
  await shot(`planet-${id}`)
}

// Tìm kiếm.
await click('Tìm kiếm')
await until(`!!document.querySelector('input[role=combobox]')`)
await send('Input.insertText', { text: 'trappist-1 e' })
await sleep(300)
for (const type of ['keyDown', 'keyUp'])
  await send('Input.dispatchKeyEvent', {
    type,
    key: 'Enter',
    code: 'Enter',
    windowsVirtualKeyCode: 13,
  })
check('tìm kiếm đưa tới hành tinh', await settled('exo-trappist-1', 'exo-trappist-1-e'))

// Thang kích thước thật.
await ev(`window.__cosmos.settings({ sizeScale: 'true' })`)
await sleep(2500)
const radius = await ev(`window.__cosmos.system().navigator.bodyRadius('exo-trappist-1-e')`)
check(
  'thang thật: bán kính TRAPPIST-1 e',
  Math.abs(radius / ((0.92 * 6371) / 149597870.7) - 1) < 1e-3,
  radius,
)
await shot('true-scale')
await ev(`window.__cosmos.settings({ sizeScale: 'exaggerated' })`)
await sleep(2000)

// 7. Tải lại trang, khôi phục phiên.
await ev(`import('/src/app/navigation.ts').then((m) => m.focusAny('exo-trappist-1-g'))`)
await settled('exo-trappist-1', 'exo-trappist-1-g')
await sleep(4500)
await open()
const restored = await ev(
  `(() => { const b = [...document.querySelectorAll('button')].find((b) => /Khôi phục|Tiếp tục/.test(b.textContent)); b?.click(); return b?.textContent ?? null })()`,
)
check(
  'khôi phục phiên về đúng hành tinh',
  await settled('exo-trappist-1', 'exo-trappist-1-g'),
  restored,
)

// Góc nhìn đã lưu: lưu ở hành tinh này, bay sang hệ khác rồi quay lại.
await click('Đã lưu')
await until(`!!document.querySelector('input[aria-label="Tên góc nhìn"]')`)
const suggested = await ev(`document.querySelector('input[aria-label="Tên góc nhìn"]').placeholder`)
await click('Lưu góc nhìn')
await sleep(400)
await ev(`import('/src/app/navigation.ts').then((m) => m.focusAny('exo-kepler-90'))`)
const left = await settled('exo-kepler-90')
await ev(
  `[...document.querySelectorAll('li.group button')].find((b) => b.textContent.startsWith(${J(suggested)})).click()`,
)
check(
  'góc nhìn đã lưu về đúng hành tinh',
  left &&
    suggested.includes('TRAPPIST-1 g') &&
    (await settled('exo-trappist-1', 'exo-trappist-1-g')),
  suggested,
)

// Lăn ra xa thì về thang thiên hà.
for (let i = 0; i < 80 && (await ev(`window.__cosmos.rig().scale()`)) === 'system'; i++) {
  await send('Input.dispatchMouseEvent', {
    type: 'mouseWheel',
    x: 960,
    y: 500,
    deltaX: 0,
    deltaY: 600,
  })
  await sleep(120)
}
check('lăn ra khỏi hệ về thiên hà', (await ev(`window.__cosmos.rig().scale()`)) === 'galaxy')

// Màn hình laptop thấp: toolbar vẫn nằm trọn trong cửa sổ hoặc cuộn được.
await size(1366, 640, false)
await sleep(500)
const bar = await ev(
  `(() => { const n = document.querySelector('nav'); const r = n.getBoundingClientRect(); const s = [n, ...n.querySelectorAll('*')].some((e) => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)); const b = [...n.querySelectorAll('button')].at(-1).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, last: b.bottom, scrolls: s } })()`,
)
check(
  'toolbar ở cửa sổ cao 640 px',
  bar.top >= 0 && bar.bottom <= 640 && (bar.last <= 640 || bar.scrolls),
  bar,
)
await shot('low-window')
await size(1024, 700, true)
await sleep(500)
const tablet = await ev(
  `(() => { const r = document.querySelector('nav').getBoundingClientRect(); return [r.top, r.bottom] })()`,
)
check('toolbar ở tablet ngang 1024×700', tablet[0] >= 0 && tablet[1] <= 700, tablet)
await click('Đóng Đã lưu')
await size(1920, 1080, false)

// Bấm đúp và menu chuột phải ở thang thiên hà.
await ev(`window.__cosmos.rig().flyTo({ position: [0, 3, 272], target: [0, 0.2, 266.7] }, 0.1)`)
await until(`window.__cosmos.rig().scale() === 'galaxy'`)
await sleep(3500)
/** Tìm nhãn của một sao đang hiện, trả về toạ độ marker. */
const marker = (name) =>
  ev(
    `(() => { const e = [...document.querySelectorAll('span[data-visible="true"]')].find((e) => e.textContent === ${J(name)}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left - 9, r.top + r.height / 2] })()`,
  )
const mouse = (type, [x, y], extra) => send('Input.dispatchMouseEvent', { type, x, y, ...extra })
const candidates = ['WASP-12', 'Kepler-186', 'Kepler-452', 'HR 8799', 'TRAPPIST-1']
let star = null
for (const n of candidates) if (!star && (await marker(n))) star = n
await shot('galaxy')
check('sao có hành tinh hiện nhãn ở thang thiên hà', !!star, await visibleLabels())
if (star) {
  const at = await marker(star)
  await mouse('mouseMoved', at)
  await sleep(200)
  await mouse('mousePressed', at, { button: 'right', buttons: 2, clickCount: 1 })
  await mouse('mouseReleased', at, { button: 'right', clickCount: 1 })
  await sleep(400)
  check(
    'menu chuột phải có "Vào hệ"',
    await ev(
      `[...document.querySelectorAll('[role=menuitem]')].some((e) => e.textContent.includes('Vào hệ'))`,
    ),
    star,
  )
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
  })
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
  })
  await sleep(300)
  for (const clickCount of [1, 2]) {
    await mouse('mousePressed', at, { button: 'left', buttons: 1, clickCount })
    await mouse('mouseReleased', at, { button: 'left', clickCount })
  }
  const id = systems.find((s) => s.name === star).id
  check('bấm đúp sao thì vào hệ', await settled(id), star)
}

// 6. Chỉ đọc.
const readOnly = await ev(
  `(() => { const s = window.__cosmos.creation.getState(); return s.objects.length })()`,
)
const buttons = await ev(
  `[...document.querySelectorAll('section button')].map((b) => b.textContent.trim())`,
)
check(
  'chỉ đọc: không có Sửa / Xoá, không lọt vào đối tượng tự tạo',
  readOnly === 0 && !buttons.some((b) => /^(Sửa|Xoá|Nhân bản)/.test(b)),
)

// 8. Tiếng Anh, điện thoại.
await ev(`window.__cosmos.settings({ language: 'en' })`)
await sleep(500)
const english = await inspector()
check(
  'tiếng Anh',
  /illustrative/i.test(english) &&
    !/[ạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(english),
  english.split('\n').slice(0, 2),
)
await ev(`window.__cosmos.settings({ language: 'vi' })`)
for (const [label, w, h] of [
  ['dọc', 390, 844],
  ['ngang', 844, 390],
]) {
  await size(w, h, true)
  await sleep(900)
  await click('Hệ hành tinh xa')
  await sleep(400)
  const box = await ev(
    `(() => { const r = document.querySelector('section[aria-label="Hệ hành tinh xa"]')?.getBoundingClientRect(); return r && [r.left, r.top, r.right, r.bottom].map(Math.round) })()`,
  )
  await shot(`phone-${w}-panel`)
  const row = await ev(
    `(() => { const b = [...document.querySelectorAll('section[aria-label="Hệ hành tinh xa"] li button')].find((b) => b.textContent.startsWith('TRAPPIST-1')); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { at: [r.left + r.width / 2, r.top + r.height / 2], height: r.height } })()`,
  )
  await send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: row.at[0], y: row.at[1] }],
  })
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const ok = await settled('exo-trappist-1')
  await sleep(800)
  const extent = await orbitExtent('trappist-1')
  check(
    `điện thoại ${label}`,
    ok &&
      box &&
      box[0] >= 0 &&
      box[1] >= 0 &&
      box[2] <= w &&
      box[3] <= h &&
      row.height >= 40 &&
      extent < 1,
    { box, row: row.height, extent: +extent.toFixed(2) },
  )
  await shot(`phone-${w}-system`)
  if (label === 'dọc') {
    await ev(
      `import('/src/features/exoplanets/actions.ts').then((m) => m.enterExoSystem('exo-kepler-90'))`,
    )
    await settled('exo-kepler-90')
  }
}

// 1. Không gọi mạng ngoài.
const outside = requests.filter((u) => /^https?:/.test(u) && !u.startsWith(new URL(url).origin))
check('không gọi máy chủ ngoài', outside.length === 0, outside.slice(0, 3))
check('không lỗi console', errors.length === 0, errors.slice(0, 5))
console.log(failed ? `${failed} FAILED` : 'ALL PASS')
ws.close()
proc.kill()
process.exit(failed ? 1 : 0)
