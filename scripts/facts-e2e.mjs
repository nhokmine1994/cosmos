// Kiểm thử kiến thức nhanh trên Chrome headless (DevTools Protocol), với server `npm run dev`
// (cần window.__cosmos và nạp module nguồn).
// node scripts/facts-e2e.mjs <chrome.exe> <thư mục profile tạm> <cổng debug> <url> [thư mục ảnh]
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
    `localStorage.setItem('cosmos-onboarding', '1'); localStorage.setItem('cosmos-touch-help', '1'); localStorage.setItem('cosmos-facts-hint', '1')`,
  )
  await sleep(1200)
  await click('CONTINUE WINDOWED')
  await until(`!!document.querySelector('nav')`)
  await sleep(500)
}
const PANEL = `document.querySelector('section[aria-label="Kiến thức nhanh"], section[aria-label="Quick facts"]')`
const BUTTON = `document.querySelector('button[aria-label^="Kiến thức nhanh:"], button[aria-label^="Quick facts:"]')`
const label = () => ev(`${BUTTON}?.getAttribute('aria-label').replace(/^[^:]+: /, '') ?? null`)
const panelOpen = () => ev(`!!${PANEL}`)
const topics = () =>
  ev(`[...(${PANEL}?.querySelectorAll('li > button') ?? [])].map((b) => b.firstChild.textContent)`)
const answers = () =>
  ev(
    `[...(${PANEL}?.querySelectorAll('li > div') ?? [])].filter((d) => d.checkVisibility()).map((d) => d.innerText)`,
  )
const clickTopic = (i) => ev(`${PANEL}.querySelectorAll('li > button')[${i}].click()`)
const focusAny = (id) => ev(`import('/src/app/navigation.ts').then((m) => m.focusAny(${J(id)}))`)
const labelIs = (name, ms = 15000) =>
  until(`${BUTTON}?.getAttribute('aria-label').endsWith(': ' + ${J(name)})`, ms)
const key = async (name, code = 27) => {
  for (const type of ['keyDown', 'keyUp'])
    await send('Input.dispatchKeyEvent', {
      type,
      key: name,
      code: name,
      windowsVirtualKeyCode: code,
      ...(name === 'Enter' && type === 'keyDown' && { text: '\r' }),
    })
}
const touch = (type, points) =>
  send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y]) => ({ x, y })) })
async function tap(at) {
  await touch('touchStart', [at])
  await touch('touchEnd', [])
  await sleep(350)
}
const center = (expr) =>
  ev(
    `(() => { const r = ${expr}.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`,
  )

/** Những gì đang chạm vào nút: nút, thanh, bảng hoặc chữ khác của giao diện (không tính nhãn 3D). */
const overlaps = () =>
  ev(`(() => {
    const b = ${BUTTON}
    const a = b.getBoundingClientRect()
    const hit = []
    for (const e of document.querySelectorAll('button, nav, section, a, input, [role=status], [role=toolbar], [role=slider], p')) {
      if (b === e || b.contains(e) || e.contains(b) || !e.checkVisibility({ opacityProperty: true })) continue
      if (e.closest('canvas, [data-visible]')) continue
      const full = e.getBoundingClientRect()
      const r = { left: full.left, top: full.top, right: full.right, bottom: full.bottom }
      // Phần cuộn khuất trong bảng không tính là đè lên.
      for (let p = e.parentElement; p; p = p.parentElement)
        if (getComputedStyle(p).overflowY !== 'visible') {
          const c = p.getBoundingClientRect()
          r.top = Math.max(r.top, c.top)
          r.bottom = Math.min(r.bottom, c.bottom)
        }
      if (r.right <= r.left || r.bottom <= r.top) continue
      if (r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top)
        hit.push(e.tagName + ':' + (e.getAttribute('aria-label') ?? e.textContent).slice(0, 40))
    }
    const top = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2)
    const inside = a.left >= 0 && a.top >= 0 && a.right <= innerWidth && a.bottom <= innerHeight
    return { hit, onTop: b.contains(top), inside, size: Math.min(a.width, a.height) }
  })()`)

await size(1920, 1080, false)
await open()

// Tiêu chí 1, 2, 5: đi khắp nơi, nút đổi theo, bảng vẫn đóng cho tới khi bấm.
check(
  'lúc mở app bảng đóng, có nút',
  !(await panelOpen()) && (await label()) !== null,
  await label(),
)
const galaxyPose = `{ position: [0, 500, 700], target: [0, 0, 0] }`
const PLACES = [
  ['galaxy', 'Thiên hà Milky Way', () => ev(`window.__cosmos.rig().flyTo(${galaxyPose}, 0.2)`)],
  [
    'core',
    'Lõi thiên hà',
    () => ev(`window.__cosmos.rig().flyTo({ position: [0, 12, 25], target: [0, 0, 0] }, 0.2)`),
  ],
  ...[
    ['mercury', 'Sao Thuỷ'],
    ['sun', 'Mặt Trời'],
    ['venus', 'Sao Kim'],
    ['earth', 'Trái Đất'],
    ['moon', 'Mặt Trăng'],
    ['mars', 'Sao Hoả'],
    ['jupiter', 'Sao Mộc'],
    ['saturn', 'Sao Thổ'],
    ['uranus', 'Sao Thiên Vương'],
    ['neptune', 'Sao Hải Vương'],
    ['exo-trappist-1', 'Hệ TRAPPIST-1'],
    ['proxima-centauri', 'Hệ Proxima Centauri'],
  ].map(([id, name]) => [id, name, () => focusAny(id)]),
]
const icons = new Map()
let autoOpened = false
for (const [id, name, go] of PLACES) {
  await go()
  const ok = await labelIs(name)
  const t0 = Date.now()
  autoOpened ||= await panelOpen()
  icons.set(id, await ev(`${BUTTON}.querySelector('svg').innerHTML`))
  await ev(`${BUTTON}.click()`)
  await sleep(250)
  const list = await topics()
  const closed = (await answers()).length === 0
  await clickTopic(1)
  await clickTopic(0)
  await sleep(100)
  const one = await answers()
  if (['sun', 'saturn', 'exo-trappist-1', 'galaxy'].includes(id)) {
    await sleep(3000)
    await shot(`desktop-${id}`)
  }
  await clickTopic(0)
  await sleep(100)
  const none = await answers()
  await ev(`${BUTTON}.click()`)
  await sleep(150)
  check(
    `nơi ${name}`,
    ok && list.length >= 4 && closed && one.length === 1 && !none.length && !(await panelOpen()),
    { ok, label: await label(), topics: list.length, first: list[0], ms: Date.now() - t0 },
  )
}
check('không nơi nào tự mở bảng', !autoOpened)
const distinct = new Set([...icons].filter(([k]) => k !== 'proxima-centauri').map(([, v]) => v))
check('biểu tượng khác nhau ở mỗi nơi', distinct.size === icons.size - 1, distinct.size)

// Toàn cảnh hệ; mặt đất Trái Đất.
await ev(
  `window.__cosmos.rig().setView({ scale: 'system', anchor: 'sun', position: [0, 30, 46], target: [0, 0, 0] }, 0)`,
)
check('toàn cảnh → Hệ Mặt Trời', await labelIs('Hệ Mặt Trời', 3000))
await ev(`${BUTTON}.click()`)
await sleep(300)
const solar = (await topics()).join(' | ')
check(
  'ba câu Hau nêu đều có ở Hệ Mặt Trời',
  /bao nhiêu hành tinh/.test(solar) &&
    /ở đâu trong Milky Way/.test(solar) &&
    /nóng bao nhiêu/.test(solar),
  solar,
)
await clickTopic(0)
await sleep(600)
await shot('desktop-solar-system')
// Đổi nơi khi bảng mở: danh sách đổi, câu đang mở đóng lại.
await focusAny('mars')
const swapped = await until(`${PANEL}?.querySelector('p')?.textContent === 'Sao Hoả'`)
check('đổi nơi khi đang mở: danh sách đổi theo', swapped && (await answers()).length === 0)
await key('Escape')
await sleep(200)
check('ESC đóng bảng', !(await panelOpen()))

// Bàn phím: Enter mở, Enter trên câu hỏi mở câu trả lời, ESC trả tiêu điểm về nút.
await ev(`${BUTTON}.focus()`)
await key('Enter', 13)
await sleep(250)
const byKey = await panelOpen()
await ev(`${PANEL}.querySelector('li > button').focus()`)
await key('Enter', 13)
await sleep(200)
const keyAnswer = (await answers()).length
await key('Escape')
await sleep(300)
check(
  'dùng bằng bàn phím',
  byKey &&
    keyAnswer === 1 &&
    !(await panelOpen()) &&
    (await ev(`document.activeElement === ${BUTTON}`)),
  { byKey, keyAnswer },
)

// Inspector nhường chỗ rồi quay lại.
const inspectorShown = () =>
  ev(`[...document.querySelectorAll('h2')].some((h) => h.textContent === 'Sao Hoả')`)
const before = await inspectorShown()
await ev(`${BUTTON}.click()`)
await sleep(300)
const during = await inspectorShown()
await ev(`${BUTTON}.click()`)
await sleep(300)
check('Inspector nhường chỗ rồi hiện lại', before && !during && (await inspectorShown()), {
  before,
  during,
})

// Creation Studio, hộp cát, cinematic, ẩn giao diện.
const panelOf = (p) =>
  ev(
    `import('/src/stores/useUiStore.ts').then((m) => m.useUiStore.getState().togglePanel(${J(p)}))`,
  )
await panelOf('create')
check('mở Creation Studio thì đổi theo', await labelIs('Creation Studio', 2000))
await ev(`${BUTTON}.click()`)
await sleep(400)
check(
  'mở được cùng lúc với Creation Studio',
  (await panelOpen()) && (await topics()).length >= 4,
  (await topics())[0],
)
await shot('desktop-studio')
await panelOf('sandbox')
await sleep(400)
check('hộp cát: ẩn nút, đóng bảng', (await label()) === null && !(await panelOpen()))
await panelOf('sandbox')

const uiState = (patch) =>
  ev(`import('/src/stores/useUiStore.ts').then((m) => m.useUiStore.setState(${J(patch)}))`)
await uiState({ uiHidden: true })
await sleep(300)
const whenHidden = await label()
await uiState({ uiHidden: false })
await sleep(300)
check('ẩn giao diện thì ẩn nút', whenHidden === null && (await label()) !== null)

// Tiêu chí 4 (tiếng Anh).
await focusAny('mars')
await labelIs('Sao Hoả')
await ev(`window.__cosmos.settings({ language: 'en' })`)
await sleep(600)
await ev(`${BUTTON}.click()`)
await sleep(300)
await clickTopic(1)
await sleep(200)
const english = await ev(`${PANEL}.innerText`)
check(
  'tiếng Anh',
  (await label()) === 'Mars' &&
    english.includes('Olympus Mons') &&
    english.includes('Source') &&
    !/[ạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(english),
)
await shot('desktop-english')
await ev(`${BUTTON}.click()`)
await ev(`window.__cosmos.settings({ language: 'vi' })`)
await sleep(500)

// Tiêu chí 6: không đè lên gì, ở 8 cỡ màn hình × 3 thang.
const VIEWS = [
  ['thiên hà', 'Thiên hà Milky Way', () => ev(`window.__cosmos.rig().flyTo(${galaxyPose}, 0.2)`)],
  ['hệ', 'Sao Thổ', () => focusAny('saturn')],
  [
    'mặt đất',
    'Mặt đất Trái Đất',
    async () => {
      await focusAny('earth')
      await labelIs('Trái Đất')
      await sleep(5000)
      const n = await ev(`import('/src/features/facts/index.ts').then(() => innerWidth)`)
      for (let i = 0; i < 60 && (await label()) !== 'Mặt đất Trái Đất'; i++) {
        await send('Input.dispatchMouseEvent', {
          type: 'mouseWheel',
          x: n / 2,
          y: 300,
          deltaX: 0,
          deltaY: -400,
        })
        await sleep(150)
      }
    },
  ],
]
for (const [viewName, place, go] of VIEWS) {
  await size(1920, 1080, false)
  await sleep(300)
  await go()
  const there = await labelIs(place)
  await sleep(2500)
  for (const [w, h, mobile] of [
    [390, 844, true],
    [360, 640, true],
    [844, 390, true],
    [667, 375, true],
    [768, 1024, true],
    [1024, 700, true],
    [1366, 640, false],
    [1920, 1080, false],
  ]) {
    await size(w, h, mobile)
    await sleep(700)
    const o = await overlaps()
    check(
      `${viewName} ${w}×${h}: nút không đè gì`,
      there && !o.hit.length && o.onTop && o.inside && o.size >= 44,
      o,
    )
    await shot(
      `fit-${viewName === 'hệ' ? 'system' : viewName === 'thiên hà' ? 'galaxy' : 'ground'}-${w}`,
    )
    await ev(`${BUTTON}.click()`)
    await sleep(350)
    const box = await ev(
      `(() => { const r = ${PANEL}.getBoundingClientRect(); const u = ${PANEL}.querySelector('ul'); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, list: u.clientHeight } })()`,
    )
    const p = await overlaps()
    check(
      `${viewName} ${w}×${h}: bảng nằm gọn, nút vẫn bấm được`,
      box.left >= 0 &&
        box.top >= 0 &&
        box.right <= w &&
        box.bottom <= h &&
        box.list >= 120 &&
        p.onTop,
      { ...box, hit: p.hit },
    )
    if (viewName !== 'thiên hà') await shot(`open-${viewName === 'hệ' ? 'system' : 'ground'}-${w}`)
    await ev(`${BUTTON}.click()`)
    await sleep(150)
  }
}

// Tiêu chí 7: cảm ứng trên điện thoại.
for (const [name, w, h] of [
  ['dọc', 390, 844],
  ['ngang', 844, 390],
]) {
  await size(w, h, true)
  // Bảng thông tin chiếm nửa trên màn hình dọc: thử ở phần cảnh còn trống.
  await focusAny('jupiter')
  await labelIs('Sao Mộc')
  await sleep(5000)
  const pose = () => ev(`window.__cosmos.rig().getView().position`)
  const moved = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])) / Math.hypot(...a)
  const p0 = await pose()
  const y = h * 0.6
  await touch('touchStart', [[w * 0.4, y]])
  for (let i = 1; i <= 8; i++) await touch('touchMove', [[w * 0.4 + i * 10, y]])
  await touch('touchEnd', [])
  await sleep(700)
  const p1 = await pose()
  const pinch = (d) => [
    [w / 2 - d, y],
    [w / 2 + d, y],
  ]
  await touch('touchStart', pinch(30))
  for (let i = 1; i <= 8; i++) await touch('touchMove', pinch(30 + i * 8))
  await touch('touchEnd', [])
  await sleep(700)
  const p2 = await pose()
  const len = (a) => Math.hypot(...a)
  check(
    `điện thoại ${name}: vuốt xoay, chụm phóng to, bảng vẫn đóng`,
    moved(p0, p1) > 0.05 && len(p2) < len(p1) * 0.95 && !(await panelOpen()),
    { drag: +moved(p0, p1).toFixed(3), zoom: +(len(p2) / len(p1)).toFixed(3) },
  )
  await tap(await center(BUTTON))
  const opened = await panelOpen()
  await tap(await center(`${PANEL}.querySelector('li > button')`))
  const shown = (await answers()).length
  const height = await ev(
    `Math.min(...[...${PANEL}.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height))`,
  )
  await sleep(300)
  await shot(`phone-${w}`)
  const q0 = await pose()
  const [ux, uy] = await center(`${PANEL}.querySelector('ul')`)
  await touch('touchStart', [[ux, uy + 60]])
  for (let i = 1; i <= 8; i++) await touch('touchMove', [[ux, uy + 60 - i * 12]])
  await touch('touchEnd', [])
  await sleep(500)
  const still = moved(q0, await pose()) < 1e-3
  await tap(await center(`${PANEL}.querySelector('header button')`))
  check(
    `điện thoại ${name}: chạm mở, chọn câu, cuộn không xoay cảnh, chạm đóng`,
    opened && shown === 1 && height >= 44 && still && !(await panelOpen()),
    { opened, shown, height, still },
  )
}

// Mở bảng khác trên điện thoại: bảng kiến thức nhường chỗ.
await size(390, 844, true)
await sleep(500)
await ev(`${BUTTON}.click()`)
await sleep(200)
await panelOf('settings')
await sleep(400)
check('điện thoại: mở bảng khác thì bảng kiến thức đóng', !(await panelOpen()))
await ev(`${BUTTON}?.click()`)
await sleep(300)
check(
  'điện thoại: mở kiến thức trên bảng khác vẫn thấy và đóng được',
  (await panelOpen()) &&
    (await ev(
      `(() => { const r = ${PANEL}.getBoundingClientRect(); return ${PANEL}.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) })()`,
    )),
)
await shot('phone-over-settings')
await key('Escape')
await key('Escape')
await sleep(300)

// Tải lại: không nhớ trạng thái mở.
await ev(`${BUTTON}.click()`)
await open()
check('tải lại trang thì bảng đóng', !(await panelOpen()))

// Chỉ ảnh vệ tinh, địa hình của mặt đất được gọi ra ngoài (có từ trước).
const outside = requests.filter(
  (u) =>
    /^https?:/.test(u) && !u.startsWith(new URL(url).origin) && !/eox\.at|amazonaws\.com/.test(u),
)
check('không có request mạng mới', outside.length === 0, outside.slice(0, 3))
check('không lỗi console', errors.length === 0, errors.slice(0, 5))
console.log(failed ? `${failed} FAILED` : 'ALL PASS')
ws.close()
proc.kill()
process.exit(failed ? 1 : 0)
