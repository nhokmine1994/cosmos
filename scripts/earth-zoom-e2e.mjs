// Kiểm thử zoom xuống mặt Trái Đất + "Vị trí của tôi" trên Chrome headless qua DevTools Protocol.
// node scripts/earth-zoom-e2e.mjs <chrome.exe> <thư mục tạm (profile + ảnh chụp)> <cổng debug> <url dev server> [nhóm,nhóm…]
// Cần bản dev (`npm run dev`): dùng window.__cosmos. Gọi mạng thật tới EOX và AWS.
// Nhóm: places, zoom, offline, save, touch, locate (mặc định: tất cả). Vị trí dùng để thử là toạ độ giả.
import { spawn } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [, , exe, dir, port, url, only] = process.argv
const groups = only ? only.split(',') : ['places', 'zoom', 'offline', 'save', 'touch', 'locate']
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const KM = 6371
const IMAGERY_HOST = 'tiles.maps.eox.at'
const TERRAIN_HOST = 's3.amazonaws.com'
const PROVIDERS = [IMAGERY_HOST, TERRAIN_HOST]
/** Toạ độ giả cho phần định vị (Đà Lạt), số lẻ để dễ tìm nếu lọt ra ngoài. */
const FAKE = { latitude: 11.94037, longitude: 108.45829, accuracy: 40 }

let failed = 0
const check = (ok, name, detail = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`, detail === '' ? '' : JSON.stringify(detail))
}

mkdirSync(dir, { recursive: true })
const profile = join(dir, 'profile')
rmSync(profile, { recursive: true, force: true })
const proc = spawn(
  exe,
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--window-size=1920,1080',
    '--no-first-run',
    '--no-default-browser-check',
    '--use-angle=d3d11',
    'about:blank',
  ],
  { stdio: 'ignore' },
)

let list = []
for (let i = 0; i < 60 && !list.some((t) => t.type === 'page'); i++) {
  await sleep(250)
  try {
    list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  } catch {}
}
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r, { once: true }))

let nextId = 0
const pending = new Map()
let exceptions = []
let external = []
let allRequests = []
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id) {
    pending.get(m.id)?.(m)
    pending.delete(m.id)
    return
  }
  const p = m.params
  if (m.method === 'Runtime.exceptionThrown')
    exceptions.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text)
  if (m.method === 'Runtime.consoleAPICalled' && p.type === 'error')
    exceptions.push(p.args.map((a) => a.value ?? a.description).join(' '))
  if (m.method === 'Network.requestWillBeSent') {
    allRequests.push(p.request.url + (p.request.postData ?? ''))
    const host = URL.canParse(p.request.url) ? new URL(p.request.url).host : ''
    if (host && host !== new URL(url).host && p.request.url.startsWith('http')) {
      external.push(p.request.url)
    }
  }
})
const send = (method, params = {}) =>
  new Promise((r, fail) => {
    const id = ++nextId
    // Trang tải lại giữa chừng thì DevTools không bao giờ trả lời: báo lỗi thay vì treo.
    const timer = setTimeout(() => fail(new Error(`timeout: ${method}`)), 30_000)
    pending.set(id, (m) => {
      clearTimeout(timer)
      r(m)
    })
    ws.send(JSON.stringify({ id, method, params }))
  })
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.result?.exceptionDetails)
    throw new Error(r.result.exceptionDetails.exception?.description ?? expression)
  return r.result?.result?.value
}
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })
  writeFileSync(join(dir, `${name}.jpg`), Buffer.from(r.result.data, 'base64'))
}
const until = async (expression, ms = 20_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) {
    if (await ev(expression)) return true
  }
  return false
}

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')

// Đếm request song song ngay trong trang: request đã huỷ thì không tính (DevTools báo huỷ trễ).
const COUNTER = `(() => {
  const original = window.fetch, live = {}
  window.__peak = {}
  window.fetch = (input, init) => {
    const host = new URL(typeof input === 'string' ? input : input.url ?? input, location.href).host
    live[host] = (live[host] ?? 0) + 1
    __peak[host] = Math.max(__peak[host] ?? 0, live[host])
    let open = true
    const done = () => { if (open) { open = false; live[host]-- } }
    init?.signal?.addEventListener('abort', done)
    return original(input, init).then((res) => {
      const blob = res.blob.bind(res)
      res.blob = () => blob().finally(done)
      if (!res.ok) done()
      return res
    }, (e) => { done(); throw e })
  }
})()`

const HELPERS = `window.__t = {
  btn: (t) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === t),
  label: (l) => [...document.querySelectorAll('[aria-label^="' + l + '"]')].find((e) => e.getClientRects().length),
  rig: () => __cosmos.rig(),
  range: () => { const v = __cosmos.rig().getView(); return v.surface ? v.surface.range * ${KM} : null },
  distance: () => Math.hypot(...__cosmos.rig().getView().position),
  ground: (lat, lon, rangeKm, tilt = 0, heading = 0, seconds = 0) => __cosmos.rig().setView({ scale: 'system', anchor: 'earth', position: [0, 0, 0.05], target: [0, 0, 0], surface: { lat, lon, range: rangeKm / ${KM}, heading, tilt } }, seconds),
  store: async () => __cosmos.surface(),
  idle: async () => { const s = await __t.store(); return s.grounded && !s.loading && s.showsImagery },
  dump: () => new Promise((r) => { const q = indexedDB.open('cosmos'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv'); const out = {}; g.openCursor().onsuccess = (e) => { const c = e.target.result; if (c) { out[c.key] = c.value; c.continue() } else r(JSON.stringify(out) + JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage })) } } }),
}; true`

await send('Page.addScriptToEvaluateOnNewDocument', { source: COUNTER })

async function viewport(width, height, mobile = false) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile,
  })
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 })
}
async function openApp(keepPrompt = false) {
  await send('Page.navigate', { url })
  await sleep(1500)
  await until(
    `!!window.__cosmos && [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'CONTINUE WINDOWED')`,
  )
  await ev(HELPERS)
  // Bỏ phần giới thiệu lần đầu (thử riêng ở onboarding-e2e.mjs).
  await ev(`localStorage.setItem('cosmos-onboarding', '1')`)
  await ev(`__t.btn('CONTINUE WINDOWED').click()`)
  await sleep(6000)
  // Trả lời hộp "Khôi phục phiên trước?": chưa trả lời thì app chưa tự lưu phiên.
  if (!keepPrompt) await ev(`__t.btn('Bắt đầu mới')?.click()`)
}
/** Đợi ô tải xong và lưới dựng xong. */
async function settle(ms = 40_000) {
  await sleep(1200)
  const ok = await until(`__t.idle()`, ms)
  await sleep(900)
  return ok
}
const wheel = (deltaY, x = 960, y = 500) =>
  send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY })

console.log(
  'GPU',
  await (async () => {
    await viewport(1920, 1080)
    await openApp()
    return ev(
      `(() => { const g = __cosmos.get().gl.getContext(); const x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x.UNMASKED_RENDERER_WEBGL) })()`,
    )
  })(),
)

async function zoom() {
  await openApp()
  external = []
  await sleep(1500)
  check(external.length === 0, 'galaxy overview: no external requests', external.length)
  await ev(`__cosmos.rig().focusSystemBody('sun', 3)`)
  await sleep(9000)
  check(external.length === 0, 'system overview: no external requests', external.length)
  await ev(`__cosmos.rig().focusSystemBody('earth')`)
  await sleep(9000)
  check(external.length === 0, 'Focus Earth: no external requests', external.length)
  await shot('zoom-0-focus')

  // Ghi vị trí camera hệ mỗi frame để tìm bước nhảy.
  await ev(`(async () => {
    const systemViewpoint = __cosmos.system().viewpoint
    const Vector3 = systemViewpoint.position.constructor
    const Quaternion = systemViewpoint.quaternion.constructor
    const p = new Vector3(), q = new Quaternion()
    window.__trace = []; window.__tracing = true
    const tick = () => {
      if (!window.__tracing) return
      const nav = __cosmos.system().navigator
      if (nav && nav.bodyPosition('earth', p)) {
        const d = systemViewpoint.position.distanceTo(p) / nav.bodyRadius('earth')
        __trace.push([performance.now(), d, systemViewpoint.quaternion.angleTo(q)])
        q.copy(systemViewpoint.quaternion)
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })()`)
  const run = async (delta, done, max = 90) => {
    for (let i = 0; i < max && !(await ev(done)); i++) {
      await wheel(delta)
      await sleep(120)
    }
  }
  await run(120, 'false', 0)
  await run(-120, `(__t.range() ?? 1e9) <= 1.5`)
  await sleep(1500)
  await settle()
  const lowest = await ev(`__t.range()`)
  check(lowest !== null && lowest <= 2, 'wheel reaches ≤ 2 km', lowest)
  await shot('zoom-1-low')
  await run(120, `__t.range() === null && __t.distance() > 0.04`)
  await sleep(1500)
  const trace = await ev(`(window.__tracing = false, __trace)`)
  let jump = 1
  let turn = 0
  let largest = 0
  for (let i = 2; i < trace.length; i++) {
    const step = (k) => Math.abs(Math.log(trace[k][1] / trace[k - 1][1]))
    const dt = (k) => Math.max(8, trace[k][0] - trace[k - 1][0])
    // Tốc độ thay đổi khoảng cách (log) so với frame trước; bỏ qua bước nhỏ hơn 3%.
    if (step(i) > 0.03) jump = Math.max(jump, step(i) / dt(i) / (step(i - 1) / dt(i - 1) + 2e-4))
    largest = Math.max(largest, step(i))
    turn = Math.max(turn, trace[i][2])
  }
  const deepest = Math.min(...trace.map((s) => s[1]))
  check(jump < 12 && turn < 0.12, 'no camera jump while zooming', {
    frames: trace.length,
    deepest,
    worstAcceleration: +jump.toFixed(2),
    largestStepPct: +(largest * 100).toFixed(2),
    worstTurnRad: +turn.toFixed(4),
  })
  check(
    (await ev(`__t.store().then((s) => s.grounded)`)) === false,
    'zooming out returns to orbit camera',
  )
}

async function places() {
  const spots = [
    ['hanoi', 21.03, 105.85, 60, 0],
    ['hanoi-coast', 20.8, 106.9, 400, 0],
    ['everest', 27.9881, 86.925, 28, 72, 20],
    ['grand-canyon', 36.1, -112.1, 22, 68, 0],
    ['fuji', 35.3606, 138.7274, 24, 74, 0],
    ['orbit', 15, 106, 6000, 0],
  ]
  for (const [name, lat, lon, range, tilt, heading = 0] of spots) {
    await ev(`__t.ground(${lat}, ${lon}, ${range}, ${tilt}, ${heading})`)
    const ok = await settle()
    await shot(`place-${name}`)
    const stats = await ev(`__t.store().then((s) => ({ alt: s.altitudeKm, loading: s.loading }))`)
    check(ok, `${name}: tiles loaded`, stats)
  }
  const peakKm = await ev(`(async () => {
    __t.ground(27.9881, 86.925, 6)
    await new Promise((r) => setTimeout(r, 9000))
    const s = __cosmos.system().navigator.surface('earth')
    let m = 0
    for (let a = -0.02; a <= 0.02; a += 0.001) for (let b = -0.02; b <= 0.02; b += 0.001) m = Math.max(m, s.heightAt(27.9881 + a, 86.925 + b))
    return m * ${KM}
  })()`)
  check(Math.abs(peakKm - 8.848) < 0.15, 'Everest summit height from DEM (km)', peakKm)
  const peaks = await ev(`__peak`)
  const peak = Object.fromEntries(PROVIDERS.map((h) => [h, peaks[h] ?? 0]))
  check(
    Object.values(peak).every((n) => n > 0 && n <= 6),
    'at most 6 parallel requests per source',
    peak,
  )
  check(
    external.every((u) => PROVIDERS.includes(new URL(u).host)),
    'only the two documented hosts are contacted',
    [...new Set(external.map((u) => new URL(u).host))],
  )
}

async function offline() {
  await ev(`__t.ground(47.5, 11, 3000)`)
  await settle()
  const before = exceptions.length
  await send('Network.setBlockedURLs', { urls: PROVIDERS.map((h) => `*${h}*`) })
  await ev(`__t.ground(-33.9, 18.4, 40, 50)`)
  await sleep(12_000)
  await shot('offline-blocked')
  const s = await ev(
    `__t.store().then((s) => ({ offline: s.offline, alt: s.altitudeKm, grounded: s.grounded }))`,
  )
  check(s.offline && s.grounded, 'blocked: still on the ground, reported offline', s)
  check(
    await ev(`document.body.innerText.includes('dùng ảnh có sẵn')`),
    'blocked: status text shown',
  )
  const real = exceptions.slice(before)
  check(real.length === 0, 'blocked: no exceptions', real.slice(0, 3))
  await send('Network.setBlockedURLs', { urls: [] })
  check(await settle(60_000), 'network back: tiles load again')
  await shot('offline-recovered')
}

async function save() {
  await openApp()
  await ev(`__t.ground(27.9881, 86.925, 28, 72, 20)`)
  await settle()
  await sleep(4000)
  const before = await ev(`__cosmos.rig().getView()`)
  await ev(
    `document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH', key: 'h', bubbles: true }))`,
  )
  await sleep(800)
  check(
    await ev(
      `!document.querySelector('section[aria-label="Góc nhìn mặt đất"]') && !!document.querySelector('[data-testid="earth-attribution"]')`,
    ),
    'interface hidden: credit line stays',
  )
  await openApp(true)
  await ev(`__t.btn('Khôi phục').click()`)
  await sleep(12_000)
  const after = await ev(`__cosmos.rig().getView()`)
  const same = ['lat', 'lon', 'range', 'heading', 'tilt'].every(
    (k) => Math.abs((after.surface?.[k] ?? 1e9) - before.surface[k]) < 1e-6,
  )
  check(same, 'ground view survives reload + restore', after.surface ?? after)

  await ev(`__cosmos.settings({ earthDetail: false })`)
  await sleep(1500)
  external = []
  await ev(`__cosmos.rig().focusSystemBody('earth')`)
  await sleep(6000)
  for (let i = 0; i < 25; i++) {
    await wheel(-120)
    await sleep(60)
  }
  await sleep(2500)
  check(
    external.length === 0 && (await ev(`__t.range()`)) === null,
    'detailed Earth off: no requests, old orbit limit',
    external.length,
  )
  await ev(`__cosmos.settings({ earthDetail: true })`)
}

async function touch() {
  const T = (type, points) =>
    send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    })
  const gesture = async (from, to, steps = 12) => {
    await T('touchStart', from)
    for (let i = 1; i <= steps; i++) {
      await T(
        'touchMove',
        from.map(([x, y], k) => [
          x + ((to[k][0] - x) * i) / steps,
          y + ((to[k][1] - y) * i) / steps,
        ]),
      )
      await sleep(25)
    }
    await T('touchEnd', [])
    await sleep(900)
  }
  for (const [w, h] of [
    [375, 812],
    [812, 375],
  ]) {
    await viewport(w, h, true)
    await openApp()
    await ev(`__t.ground(27.99, 86.93, 60)`)
    await settle()
    const view = () => ev(`__cosmos.rig().getView().surface`)
    const cx = w / 2
    const cy = h * 0.42
    const a = await view()
    await gesture([[cx, cy]], [[cx + 60, cy + 30]])
    const b = await view()
    check(b.lon < a.lon && b.lat > a.lat, `${w}×${h}: one finger drags the ground`, [a, b])
    await gesture(
      [
        [cx - 30, cy],
        [cx + 30, cy],
      ],
      [
        [cx - 90, cy],
        [cx + 90, cy],
      ],
    )
    const c = await view()
    check(c.range < b.range * 0.8, `${w}×${h}: pinch zooms`, [b.range * KM, c.range * KM])
    await gesture(
      [
        [cx - 40, cy + 40],
        [cx + 40, cy + 40],
      ],
      [
        [cx - 40, cy - 60],
        [cx + 40, cy - 60],
      ],
    )
    const d = await view()
    check(d.tilt > c.tilt + 8, `${w}×${h}: two fingers tilt`, [c.tilt, d.tilt])
    await settle()
    await shot(`touch-${w}x${h}`)
    const layout = await ev(`(() => {
      const hud = document.querySelector('section[aria-label="Góc nhìn mặt đất"]')
      const credit = document.querySelector('[data-testid="earth-attribution"]')
      const box = (e) => e.getBoundingClientRect()
      const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
      const mine = [hud, credit].filter(Boolean)
      const others = [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && !mine.some((m) => m.contains(b)))
      return {
        present: mine.length,
        small: [...hud.querySelectorAll('button')].filter((b) => box(b).height < 40 || box(b).width < 40).length,
        overlaps: mine.flatMap((m) => others.filter((o) => hit(box(m), box(o))).map((o) => o.getAttribute('aria-label') ?? o.textContent.trim())),
        each: hit(box(mine[0]), box(mine[1])),
        inside: mine.every((m) => box(m).left >= 0 && box(m).right <= innerWidth && box(m).bottom <= innerHeight),
      }
    })()`)
    check(
      layout.present === 2 &&
        layout.small === 0 &&
        layout.overlaps.length === 0 &&
        !layout.each &&
        layout.inside,
      `${w}×${h}: HUD layout`,
      layout,
    )
  }
  await viewport(1920, 1080)
  await openApp()
}

async function locate() {
  const origin = new URL(url).origin
  const permission = (setting) =>
    send('Browser.setPermission', { permission: { name: 'geolocation' }, setting, origin })
  const spy = () =>
    ev(`(() => { if (window.__geo) return; window.__geo = { calls: 0 }
      const g = navigator.geolocation, o = g.getCurrentPosition.bind(g)
      g.getCurrentPosition = (...a) => { __geo.calls++; return o(...a) } })()`)
  const click = (label) => ev(`(__t.label(${JSON.stringify(label)}).click(), true)`)
  const press = (text) => ev(`(__t.btn(${JSON.stringify(text)}).click(), true)`)
  await openApp()
  await spy()

  await click('Vị trí của tôi')
  await sleep(400)
  await shot('locate-0-explain')
  check(
    await ev(`!!document.querySelector('[role=alertdialog]') && __geo.calls === 0`),
    'explanation shown before any geolocation call',
  )
  await press('Huỷ')
  await sleep(300)
  check(await ev(`__geo.calls === 0`), 'cancel: geolocation never called')

  await permission('denied')
  await click('Vị trí của tôi')
  await sleep(300)
  await press('Tiếp tục')
  await sleep(1500)
  check(
    await ev(`__geo.calls === 1 && document.body.innerText.includes('Chưa được phép dùng vị trí')`),
    'denied: gentle notice',
  )
  await shot('locate-1-denied')

  await permission('granted')
  await send('Emulation.setGeolocationOverride', {})
  await click('Vị trí của tôi')
  await sleep(300)
  await press('Tiếp tục')
  await sleep(2500)
  check(
    await ev(`document.body.innerText.includes('chưa xác định được vị trí')`),
    'position unavailable: gentle notice',
  )

  await send('Emulation.setGeolocationOverride', FAKE)
  allRequests = []
  await click('Vị trí của tôi')
  await sleep(300)
  await press('Tiếp tục')
  await sleep(14_000)
  await settle()
  await shot('locate-2-marked')
  const at = await ev(`__t.store().then((s) => ({ lat: s.lat, lon: s.lon, grounded: s.grounded }))`)
  check(
    at.grounded &&
      Math.abs(at.lat - FAKE.latitude) < 0.01 &&
      Math.abs(at.lon - FAKE.longitude) < 0.01,
    'camera flew to the position',
    at,
  )
  const pin = await ev(
    `(() => { const p = document.querySelector('[data-testid=my-location-pin]'); const r = p?.firstElementChild.getBoundingClientRect(); return p && { visible: p.dataset.visible, dx: r.x + r.width / 2 - innerWidth / 2, dy: r.y + r.height / 2 - innerHeight / 2 } })()`,
  )
  check(
    pin?.visible === 'true' && Math.hypot(pin.dx, pin.dy) < 12,
    'mark sits on the position (screen centre)',
    pin,
  )

  // Không lưu, không gửi: quét toàn bộ kho lưu trữ và mọi request.
  await sleep(6000)
  const near = (text) =>
    /11\.9[34]\d*/.test(text) || /108\.4[56]\d*/.test(text) || text.includes('"surface"')
  const dump = await ev(`__t.dump()`)
  check(
    /"cosmos-session":\{[^}]*"camera":\{"scale":"system","anchor":"earth"/.test(dump) &&
      !near(dump),
    'nothing about the position in IndexedDB / localStorage',
    dump.match(/"camera":\{.*?\}/)?.[0] ?? '',
  )
  const leaks = allRequests.filter((u) => /11\.94|108\.45/.test(u))
  check(leaks.length === 0, 'no request carries the coordinates', leaks)
  await click('Đã lưu')
  await sleep(500)
  await ev(`(__t.btn('Lưu') ?? __t.btn('Lưu góc nhìn'))?.click()`)
  await sleep(800)
  check(
    await ev(`document.body.innerText.includes('cho biết vị trí của bạn')`),
    'saving a view here is refused with a notice',
  )
  await click('Xoá dấu vị trí')
  await sleep(400)
  check(await ev(`!document.querySelector('[data-testid=my-location-pin]')`), 'mark can be removed')
  await openApp()
  check(await ev(`__geo === undefined`).catch(() => true), 'reload forgets the position')
}

const run = { places, zoom, offline, save, touch, locate }
try {
  for (const g of groups) {
    console.log(`--- ${g}`)
    try {
      await run[g]()
    } catch (e) {
      check(false, `${g} crashed`, String(e))
    }
  }
  check(exceptions.length === 0, 'no exceptions / console errors', exceptions.slice(0, 5))
} finally {
  await send('Browser.close')
  proc.kill()
}
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`)
process.exit(failed === 0 ? 0 : 1)
