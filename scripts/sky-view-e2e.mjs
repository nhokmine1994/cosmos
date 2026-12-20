// Kiểm thử việc ngửa lên trời từ góc nhìn mặt đất trên Chrome headless (DevTools Protocol), với server `npm run dev`
// (cần window.__cosmos và nạp module nguồn). Vị trí giả lập ở Sydney.
// node scripts/sky-view-e2e.mjs <chrome.exe> <thư mục profile tạm> <cổng debug> <url> [thư mục ảnh] [desktop|phone]
import { spawn } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

const [, , exe, profile, port, url, shots, only] = process.argv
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
  if (m.method === 'Runtime.exceptionThrown')
    errors.push('exception: ' + m.params.exceptionDetails.exception?.description)
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
    errors.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description).join(' '))
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
    errors.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url ?? ''))
})
const send = (method, params = {}) =>
  new Promise((r, reject) => {
    const timer = setTimeout(() => reject(new Error(`CDP không trả lời: ${method}`)), 60_000)
    pending.set(++id, (m) => {
      clearTimeout(timer)
      if (m.error) errors.push(`${method}: ${m.error.message}`)
      r(m)
    })
    ws.send(JSON.stringify({ id, method, params }))
  })
ws.addEventListener('close', () => console.log('WebSocket đã đóng'))
process.on('uncaughtException', (e) => {
  console.log('FAIL', e.message)
  proc.kill()
  process.exit(1)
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
const call = (file, code) => ev(`import(${J(file)}).then((m) => { ${code} })`)
const byText = (t) =>
  `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${J(t)})`

const mouse = (type, x, y, button = 'left') =>
  send('Input.dispatchMouseEvent', {
    type,
    x,
    y,
    button,
    buttons: button === 'left' ? 1 : 2,
    clickCount: 1,
  })
const touch = (type, points) =>
  send('Input.dispatchTouchEvent', {
    type,
    touchPoints: points.map(([x, y], i) => ({ x, y, id: i })),
  })
async function drag(dx, dy, { finger, cx, cy }) {
  const n = 20
  const at = (i) => [cx - dx / 2 + (dx * i) / n, cy - dy / 2 + (dy * i) / n]
  if (finger) await touch('touchStart', [at(0)])
  else await mouse('mousePressed', ...at(0))
  for (let i = 1; i <= n; i++) {
    if (finger) await touch('touchMove', [at(i)])
    else await mouse('mouseMoved', ...at(i))
    await sleep(12)
  }
  if (finger) await touch('touchEnd', [])
  else await mouse('mouseReleased', ...at(n))
}
/** Nghiêng: kéo phải (chuột) hoặc hai ngón cùng chiều. dy < 0 = ngửa lên. */
async function tilt(dy, { finger, cx, cy }) {
  const n = 24
  const at = (i) => cy - dy / 2 + (dy * i) / n
  const two = (y) => [
    [cx - 45, y],
    [cx + 45, y],
  ]
  if (finger) await touch('touchStart', two(at(0)))
  else await mouse('mousePressed', cx, at(0), 'right')
  for (let i = 1; i <= n; i++) {
    if (finger) await touch('touchMove', two(at(i)))
    else await mouse('mouseMoved', cx, at(i), 'right')
    await sleep(16)
  }
  if (finger) await touch('touchEnd', [])
  else await mouse('mouseReleased', cx, at(n), 'right')
}
/** Ghi hướng camera mỗi frame; trả về góc quay lớn nhất giữa hai frame (độ) và có đổi chiều không. */
const record = () =>
  ev(`(() => { const r = (window.__rec = []); const f = () => {
    const c = __cosmos.get().camera, l = __cosmos.rig().getSkyLook(), s = __cosmos.rig().getView().surface
    r.push({ t: performance.now(), q: c.quaternion.toArray(), sky: !!l, range: s?.range, lat: s?.lat }); window.__raf = requestAnimationFrame(f) }; f() })()`)
const recorded = () =>
  ev(`(() => { cancelAnimationFrame(window.__raf); const r = window.__rec; let max = 0, swaps = 0, slow = 0
    for (let i = 1; i < r.length; i++) {
      const d = Math.abs(r[i].q.reduce((s, v, k) => s + v * r[i - 1].q[k], 0))
      slow = Math.max(slow, r[i].t - r[i - 1].t)
      max = Math.max(max, (2 * Math.acos(Math.min(1, d)) * 180) / Math.PI)
      if (r[i].sky !== r[i - 1].sky) swaps++
    }
    return { frames: r.length, maxDeg: +max.toFixed(2), swaps, slowMs: Math.round(slow) } })()`)
const key = async (code, k = code.replace('Key', '').toLowerCase()) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k })
  await sleep(60)
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k })
  await sleep(150)
}
/** Bấm thật tại giữa nút (phát hiện nút bị che). */
async function press(expr, finger) {
  const p = await ev(
    `(() => { const b = ${expr}; if (!b) return null; b.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); const r = b.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; return { x, y, hit: b.contains(document.elementFromPoint(x, y)) } })()`,
  )
  if (!p?.hit) return false
  if (finger) {
    await touch('touchStart', [[p.x, p.y]])
    await touch('touchEnd', [])
  } else {
    await mouse('mousePressed', p.x, p.y)
    await mouse('mouseReleased', p.x, p.y)
  }
  await sleep(300)
  return true
}
const sky = () =>
  ev(
    `import('/src/stores/useSkyStore.ts').then((m) => { const s = m.useSkyStore.getState(); return { active: s.active, place: s.place, r: s.readout } })`,
  )
const look = () => ev(`__cosmos.rig().getSkyLook()`)
const lookAt = async (az, alt) => {
  await ev(`__cosmos.rig().lookAtSky({ az: ${az}, alt: ${alt} }), 0`)
  await sleep(1300)
}
const time = (iso) =>
  ev(
    `import('/src/stores/useSimStore.ts').then((m) => { m.useSimStore.getState().jumpTo(Date.parse(${J(iso)})); m.useSimStore.getState().setPlaying(false) })`,
  ).then(() => sleep(500))
const setUi = (patch) =>
  ev(`import('/src/stores/useUiStore.ts').then((m) => m.useUiStore.setState(${J(patch)})), 0`).then(
    () => sleep(250),
  )
/** Nghiêng của chân trời: thành phần "lên" của trục phải camera trong hệ tại chỗ (0 = thẳng). */
const roll = () =>
  ev(`import('/src/engine/camera/skyViewpoint.ts').then((m) => {
    const c = __cosmos.get().camera
    const f = m.skyViewpoint.frame.clone()
    const q = f.invert().multiply(c.quaternion)
    return +(2 * (q.x * q.y + q.w * q.z)).toFixed(5) + 0
  })`)
/** Phân tích ảnh màn hình (không giao diện) bằng một hàm nhận (pixel, rộng, cao). */
async function pixels(fn) {
  await setUi({ uiHidden: true })
  const r = await send('Page.captureScreenshot', { format: 'png' })
  await setUi({ uiHidden: false })
  return ev(`(async () => {
    const img = new Image(); img.src = 'data:image/png;base64,${r.result.data}'; await img.decode()
    const c = new OffscreenCanvas(img.width, img.height).getContext('2d'); c.drawImage(img, 0, 0)
    return (${fn})(c.getImageData(0, 0, img.width, img.height).data, img.width, img.height)
  })()`)
}
const bandMean = (a, b) =>
  pixels(
    `(d, w, h) => { let s = [0, 0, 0], n = 0; for (let y = Math.floor(h * ${a}); y < h * ${b}; y += 2) for (let x = 0; x < w; x += 2) { const i = (y * w + x) * 4; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++ } return s.map((v) => Math.round(v / n)) }`,
  )
/** Số điểm sáng nổi hẳn trên nền xung quanh. */
const starCount = () =>
  pixels(
    `(d, w, h) => { const l = (x, y) => d[(y * w + x) * 4 + 1]; let n = 0; for (let y = 4; y < h * 0.6; y++) for (let x = 4; x < w - 4; x++) { const v = l(x, y); if (v > 60 && v >= l(x - 1, y) && v > l(x + 1, y) && v >= l(x, y - 1) && v > l(x, y + 1) && v > 2 * Math.max(l(x - 4, y), l(x + 4, y), l(x, y - 4), l(x, y + 4)) + 12) n++ } return n }`,
  )

await send('Browser.grantPermissions', {
  permissions: ['geolocation'],
  origin: new URL(url).origin,
})
await send('Emulation.setGeolocationOverride', {
  latitude: -33.8688,
  longitude: 151.2093,
  accuracy: 30,
})

async function load() {
  navigating = true
  await send('Page.navigate', { url })
  await sleep(500)
  navigating = false
  await until(`document.readyState === 'complete' && !!window.__cosmos`)
  await ev(
    `localStorage.setItem('cosmos-onboarding', '1'), localStorage.setItem('cosmos-facts-hint', '1'), localStorage.setItem('cosmos-touch-help', '1'), 0`,
  )
  await until(`!!${byText('CONTINUE WINDOWED')}`)
  await sleep(1000)
  await ev(`${byText('CONTINUE WINDOWED')}.click()`)
  await until(
    `import('/src/stores/useUiStore.ts').then((m) => m.useUiStore.getState().phase === 'explore')`,
  )
  await ev(
    `import('/src/stores/useAppStore.ts').then((m) => m.useAppStore.getState().updateSettings({ language: 'vi' })), 0`,
  )
  await sleep(800)
}
const view = () => ev(`__cosmos.rig().getView()`)
const pose = () =>
  ev(
    `(() => { const c = __cosmos.get().camera; return { q: c.quaternion.toArray(), p: c.position.toArray(), fov: c.fov } })()`,
  )
const HANOI = { lat: 21.03, lon: 105.85 }
const ground = async (surface) => {
  await ev(
    `__cosmos.rig().setView({ scale: 'system', anchor: 'earth', position: [0, 0, 0.001], target: [0, 0, 0], surface: ${J(surface)} }, 0), 0`,
  )
  await until(
    `__cosmos.surface().grounded && Math.abs(__cosmos.surface().lat - ${surface.lat}) < 0.4`,
  )
  await sleep(2500)
  await ev(
    `import('/src/stores/useSelectionStore.ts').then((m) => m.useSelectionStore.getState().select(null)), 0`,
  )
  await sleep(600)
}
const update = (patch) =>
  ev(
    `import('/src/stores/useAppStore.ts').then((m) => m.useAppStore.getState().updateSettings(${J(patch)})), 0`,
  )
const samePlace = (s, want, eps = 1e-3) =>
  !!s && Math.abs(s.lat - want.lat) < eps && Math.abs(s.lon - want.lon) < eps

for (const [device, w, h, finger] of [
  ['desktop', 1600, 900, false],
  ['phone', 390, 844, true],
]) {
  if (only && only !== device) continue
  await size(w, h, finger)
  await load()
  const at = { finger, cx: w / 2, cy: h * 0.42 }
  // Điện thoại: kéo ở mép trái, tránh thanh thời gian ở giữa.
  const vertical = finger ? { ...at, cx: 40 } : at
  const say = (name, ok, detail) => check(`${device}: ${name}`, ok, detail)

  say(
    'toolbar không còn nút ngắm trời',
    (await ev(`document.querySelectorAll('button[aria-label^="Ngắm trời"]').length`)) === 0,
  )

  // 1. Một cử chỉ nghiêng đi thẳng từ mặt đất lên trời rồi về, không nút bấm.
  await time('2026-12-10T15:00:00Z')
  await ground({ ...HANOI, range: 0.0006, heading: 170, tilt: 65 })
  const before = (await view()).surface
  const groundFov = (await pose()).fov
  const hint = `[...document.querySelectorAll('p')].some((p) => p.textContent.includes('ngửa lên ngắm trời'))`
  say('thấy chân trời thì có dòng nhắc', await ev(hint))
  await shot(`${device}-ground`)
  await record()
  await tilt(-240, at)
  await sleep(900)
  const up = await recorded()
  let s = await sky()
  let l = await look()
  say('nghiêng lên liền một mạch thì thành bầu trời', s.active && l.alt > 15, { s, l })
  say('không giật, chuyển đúng một lần', up.maxDeg < 5 && up.swaps === 1, up)
  say('đứng đúng điểm đang xem', samePlace(s.place, HANOI), s.place)
  say('giữ hướng đang nhìn', Math.abs(l.az - 170) < 1, l)
  say('chân trời thẳng', Math.abs(await roll()) < 2e-3, await roll())
  say(
    'ghi nguồn ảnh vẫn hiện khi còn thấy mặt đất',
    await ev(`document.body.innerText.includes('EOX')`),
  )
  await shot(`${device}-sky`)
  await record()
  await tilt(240, at)
  await sleep(900)
  const down = await recorded()
  s = await sky()
  let g = (await view()).surface
  say('nghiêng xuống lại thì về mặt đất', !s.active && (await look()) === null, g)
  say('lúc về cũng không giật', down.maxDeg < 5 && down.swaps === 1, down)
  say(
    'vẫn đúng điểm, độ cao, góc mở cũ',
    samePlace(g, HANOI) &&
      Math.abs(g.range / before.range - 1) < 0.02 &&
      (await pose()).fov === groundFov,
    { g, fov: (await pose()).fov, groundFov },
  )
  say('làm được rồi thì thôi nhắc', !(await ev(hint)))

  // 2. Một ngón / chuột trái: nắm bầu trời thì ngửa lên, nắm mặt đất thì di chuyển như cũ.
  await ground({ ...HANOI, range: 0.0006, heading: 170, tilt: 76 })
  const horizonSide = { ...vertical, cx: finger ? 40 : w / 2 }
  const pull = h * 0.5
  await drag(0, pull, { ...horizonSide, cy: h * 0.16 + pull / 2 })
  await sleep(800)
  s = await sky()
  say('kéo bầu trời xuống thì ngửa lên', s.active && samePlace(s.place, HANOI), {
    s,
    l: await look(),
  })
  for (let i = 0; i < 6 && (await sky()).active; i++) {
    await drag(0, -h * 0.35, vertical)
    await sleep(500)
  }
  g = (await view()).surface
  say(
    'kéo bầu trời lên thì về mặt đất, đất không trôi theo',
    !(await sky()).active && samePlace(g, HANOI),
    g,
  )
  await ground({ ...HANOI, range: 0.0006, heading: 0, tilt: 60 })
  await drag(0, 150, { ...vertical, cy: h * 0.6 })
  await sleep(700)
  g = (await view()).surface
  say(
    'kéo ở phần mặt đất vẫn là di chuyển',
    !(await sky()).active && g.lat > HANOI.lat && Math.abs(g.tilt - 60) < 0.5,
    g,
  )

  // 3. Nhìn quanh đủ vòng, ngửa tới thiên đỉnh, phóng to.
  await ground({ ...HANOI, range: 0.0006, heading: 170, tilt: 65 })
  await tilt(-240, at)
  await sleep(700)
  let turned = 0
  let prev = (await look()).az
  for (let i = 0; i < 60 && Math.abs(turned) < 370; i++) {
    await drag(-w * 0.7, 0, at)
    await sleep(350)
    const az = (await look()).az
    turned += ((az - prev + 540) % 360) - 180
    prev = az
  }
  say('kéo ngang đi trọn 360°', turned > 360, +turned.toFixed(0))
  // Bắt đầu kéo dưới thẻ thông tin ở góc trên.
  for (let i = 0; i < 8; i++) await drag(0, h * 0.4, { ...vertical, cy: h * 0.52 })
  await sleep(900)
  const top = await look()
  say('ngửa tới thiên đỉnh, không lật', Math.abs(top.alt - 90) < 0.1, top)
  await shot(`${device}-zenith`)
  await drag(w * 0.5, 0, at)
  await sleep(700)
  say('xoay được khi nhìn thẳng đỉnh đầu', Math.abs((await look()).az - top.az) > 10, await look())
  const fov0 = (await look()).fov
  if (finger) {
    await touch('touchStart', [
      [150, 400],
      [240, 400],
    ])
    for (let i = 1; i <= 15; i++) {
      await touch('touchMove', [
        [150 - i * 5, 400],
        [240 + i * 5, 400],
      ])
      await sleep(16)
    }
    await touch('touchEnd', [])
  } else {
    for (let i = 0; i < 5; i++) {
      await send('Input.dispatchMouseEvent', {
        type: 'mouseWheel',
        x: 800,
        y: 450,
        deltaX: 0,
        deltaY: -200,
      })
      await sleep(40)
    }
  }
  await sleep(900)
  say('phóng to được', (await look()).fov < fov0 * 0.6, { fov0, after: await look() })
  await key('KeyR')
  await sleep(1800)
  l = await look()
  say('R về mức thường', Math.abs(l.alt - 20) < 0.5 && Math.abs(l.fov - fov0) < 0.3, l)

  // 4. Trời đêm, ngày.
  await time('2026-08-12T15:30:00Z')
  await lookAt(200, 35)
  await shot(`${device}-milky-way`)
  const stars = await starCount()
  say('đêm không trăng thấy nhiều sao', stars > 120, stars)
  const milky = await bandMean(0.05, 0.6)
  await lookAt(20, 35)
  const away = await bandMean(0.05, 0.6)
  say('dải Ngân Hà sáng hơn vùng trời đối diện', milky[1] > away[1] + 4, { milky, away })
  say('bấm được "Tới ngày"', await press(byText('Tới ngày'), finger))
  await sleep(900)
  s = await sky()
  const skyMean = await bandMean(0.05, 0.3)
  say(
    'ban ngày trời xanh sáng',
    s.r.sunAlt > 10 && skyMean[2] > 110 && skyMean[2] > skyMean[0] + 20,
    {
      sunAlt: s.r.sunAlt,
      skyMean,
    },
  )
  say('ban ngày không có sao', (await starCount()) < 5, await starCount())
  say('bấm được "Tới đêm"', await press(byText('Tới đêm'), finger))
  await sleep(900)
  s = await sky()
  say('tới đêm là tối hẳn', s.r.sunAlt < -17, s.r.sunAlt)

  // 5. Mặt Trăng đúng chỗ, đúng phía sáng (trăng lưỡi liềm đầu tháng và cuối tháng).
  for (const [name, iso] of [
    ['thượng huyền', '2026-12-17T12:00:00Z'],
    ['hạ huyền', '2026-12-30T21:00:00Z'],
  ]) {
    await time(iso)
    s = await sky()
    await lookAt(s.r.moonAz, s.r.moonAlt)
    const expect =
      await ev(`Promise.all([import('/src/features/sky-view/astro/sky.ts'), import('/src/engine/time/simClock.ts'), import('/src/engine/camera/skyViewpoint.ts')]).then(([a, c, m]) => {
      const st = a.computeSky(c.simClock.ms, ${HANOI.lat}, ${HANOI.lon})
      const cam = __cosmos.get().camera, V = cam.position.constructor
      const p = new V(...a.toLocal(st.moon.toSun, st.frame)).applyQuaternion(m.skyViewpoint.frame).applyQuaternion(cam.quaternion.clone().invert())
      const l = Math.hypot(p.x, p.y); return { x: p.x / l, y: -p.y / l, fraction: st.moon.fraction }
    })`)
    const seen = await pixels(
      `(d, w, h) => { let n = 0, sx = 0, sy = 0; const R = 17; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { if (x * x + y * y > R * R) continue; const i = (Math.round(h / 2 + y) * w + Math.round(w / 2 + x)) * 4; const v = d[i + 1] > 110 ? 1 : 0; n += v; sx += v * x; sy += v * y } const l = Math.hypot(sx, sy) || 1; return { lit: n / (Math.PI * R * R), x: sx / l, y: sy / l } }`,
    )
    say(
      `${name}: Mặt Trăng nằm đúng chỗ tính, đúng phía sáng, đúng phần sáng`,
      seen.x * expect.x + seen.y * expect.y > 0.95 && Math.abs(seen.lit - expect.fraction) < 0.15,
      { expect, seen, r: s.r },
    )
    await shot(`${device}-moon-${name === 'hạ huyền' ? 'last' : 'first'}`)
  }

  // 6. Phím cũ không mở bảng ẩn; H ẩn giao diện; ESC về đúng góc nhìn trước khi ngửa lên.
  for (const c of ['KeyB', 'KeyG', 'KeyN', 'KeyV', 'KeyF', 'Slash'])
    await key(c, c === 'Slash' ? '/' : undefined)
  const ui = await ev(
    `Promise.all([import('/src/stores/useUiStore.ts'), import('/src/stores/useCinematicStore.ts')]).then(([u, c]) => ({ panel: u.useUiStore.getState().openPanel, cin: c.useCinematicStore.getState().active }))`,
  )
  say('phím cũ không mở bảng ẩn', ui.panel === null && !ui.cin && (await sky()).active, ui)
  await key('KeyH')
  const hidden = await ev(`document.querySelectorAll('section').length`)
  say('H ẩn thanh thông tin, vẫn nhìn trời', hidden === 0 && (await sky()).active, hidden)
  await key('KeyH')
  if (finger) say('bấm được "Về mặt đất"', await press(byText('Về mặt đất'), finger))
  else await key('Escape', 'Escape')
  await sleep(2500)
  g = (await view()).surface
  say(
    'ESC / Về mặt đất trả lại góc nhìn cũ',
    !(await sky()).active &&
      samePlace(g, HANOI) &&
      Math.abs(g.tilt - 65) < 0.5 &&
      Math.abs(g.heading - 170) < 0.5,
    g,
  )

  // 7. Giữ phím Q đi thẳng lên trời, E đi xuống; tua nhanh thì tự về tốc độ thật rồi trả lại.
  await update({ timeScale: 86400 })
  const hold = async (code, ms) => {
    const k = code.replace('Key', '').toLowerCase()
    await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k })
    await sleep(ms)
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k })
    await sleep(600)
  }
  const rate = () => ev(`__cosmos.settings().timeScale`)
  await hold('KeyQ', 900)
  say('giữ Q: lên trời, về tốc độ thật', (await sky()).active && (await rate()) === 1, await look())
  await hold('KeyE', 1100)
  say(
    'giữ E: về mặt đất, trả lại tốc độ',
    !(await sky()).active && (await rate()) === 86400,
    await rate(),
  )
  await update({ timeScale: 1 })

  // 8. Ở cao vẫn ngửa lên được, vừa ngửa vừa hạ xuống; nhìn xuống lại bình thường.
  await time('2026-12-10T04:00:00Z')
  await ground({ ...HANOI, range: 0.05, heading: 0, tilt: 75 })
  await tilt(-200, at)
  await sleep(1500)
  say(
    'từ ~320 km cũng lên trời được và hạ xuống gần mặt đất',
    (await sky()).active && (await ev(`__cosmos.surface().altitudeKm`)) < 30,
    await ev(`__cosmos.surface().altitudeKm`),
  )
  await shot(`${device}-from-high`)
  await key('Escape', 'Escape')
  await sleep(2500)
  g = (await view()).surface
  say('ESC trả lại độ cao cũ', !(await sky()).active && Math.abs(g.range - 0.05) < 0.002, g)

  // 9. Vị trí của tôi: giải thích, hỏi, chuyển chỗ; không lưu.
  await ground({ ...HANOI, range: 0.0006, heading: 0, tilt: 70 })
  await tilt(-240, at)
  await sleep(700)
  say('bấm được "Vị trí của tôi"', await press(byText('Vị trí của tôi'), finger))
  say('có giải thích trước', await until(`!!${byText('Tiếp tục')}`, 3000))
  say('bấm được Tiếp tục', await press(byText('Tiếp tục'), finger))
  await until(
    `import('/src/stores/useSkyStore.ts').then((m) => m.useSkyStore.getState().place.lat < -30)`,
    8000,
  )
  await sleep(1500)
  s = await sky()
  const card = await ev(
    `document.querySelector('section[aria-label^="Ngắm trời"]')?.innerText ?? ''`,
  )
  say(
    'đứng tại vị trí giả lập, vẫn nhìn trời, không hiện toạ độ',
    s.active &&
      Math.abs(s.place.lat + 33.8688) < 1e-6 &&
      card.includes('Vị trí của bạn') &&
      !/33[.,]8/.test(card),
    { s, card },
  )
  await shot(`${device}-sydney`)
  await sleep(6500)
  const stored = await ev(`(async () => {
    let all = JSON.stringify({ ...localStorage })
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise((r, x) => { const q = indexedDB.open(name); q.onsuccess = () => r(q.result); q.onerror = x })
      for (const store of db.objectStoreNames) all += JSON.stringify(await new Promise((r) => { const q = db.transaction(store).objectStore(store).getAll(); q.onsuccess = () => r(q.result) }))
      db.close()
    }
    return { size: all.length, leak: /33[.,]86|151[.,]20/.test(all) }
  })()`)
  say('toạ độ của người dùng không bị lưu', stored.size > 50 && !stored.leak, stored)

  // 10. Lệnh bay tới nơi khác tự thôi nhìn trời.
  await record()
  await ev(`__cosmos.rig().focusSystemBody('mars'), 0`)
  await sleep(700)
  const away2 = await recorded()
  say(
    'bay tới nơi khác: rời bầu trời, không giật',
    !(await sky()).active && away2.maxDeg < 8,
    away2,
  )
  await sleep(6000)
  say(
    'tới nơi, góc mở như thường',
    (await pose()).fov === groundFov && (await view()).anchor === 'mars',
  )

  // 11. Nhật thực toàn phần 12/08/2026 ở Tây Ban Nha, thời gian vẽ, toolbar không đè thanh Orbit.
  if (!finger) {
    await time('2026-08-12T18:29:30Z')
    await ground({ lat: 42.34, lon: -3.7, range: 0.0006, heading: 283, tilt: 75 })
    const groundCost = await ev(`__cosmos.benchmark(60, 3)`)
    await tilt(-120, at)
    await sleep(900)
    await lookAt(283, 8)
    s = await sky()
    say('Burgos lúc nhật thực: Mặt Trời còn trên chân trời', s.r.sunAlt > 5 && s.r.sunAlt < 12, s.r)
    await shot('desktop-eclipse')
    const skyCost = await ev(`__cosmos.benchmark(60, 3)`)
    say(
      'vẽ không chậm hơn góc nhìn mặt đất',
      skyCost.msPerFrame <= groundCost.msPerFrame * 1.15 + 0.3,
      {
        groundCost,
        skyCost,
      },
    )
    await time('2026-12-20T16:50:00Z')
    await lookAt(235, 12)
    await shot('desktop-burgos-sunset')
    await key('Escape', 'Escape')
    await sleep(2000)
    for (const height of [600, 650, 720, 768, 860, 900]) {
      await size(1440, height, false)
      await sleep(500)
      const gap = await ev(
        `(() => { const b = [...document.querySelectorAll('button[aria-label]')].find((x) => x.getAttribute('aria-label').startsWith('Về toàn cảnh')); let bar = b; while (bar && getComputedStyle(bar).position !== 'fixed') bar = bar.parentElement; return document.querySelector('[role=radiogroup]').getBoundingClientRect().top - bar.getBoundingClientRect().bottom })()`,
      )
      say(`toolbar không đè thanh chế độ camera ở cửa sổ cao ${height}`, gap >= 0, gap)
    }
  }
}
check('không có lỗi console', errors.length === 0, errors.slice(0, 8))
console.log(failed ? `${failed} FAILED` : 'ALL PASS')
ws.close()
proc.kill()
process.exit(failed ? 1 : 0)
