// Kiểm thử chế độ ngắm trời từ mặt đất trên Chrome headless (DevTools Protocol), với server `npm run dev`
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

const mouse = (type, x, y) =>
  send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1 })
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
const label = (t) => `document.querySelector('button[aria-label^=${J(t)}]')`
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
  ev(`import('/src/features/sky-view/site.ts').then((m) => {
    const c = __cosmos.get().camera
    const f = c.quaternion.clone(); m.skyFrame(f)
    const q = f.invert().multiply(c.quaternion)
    return +(2 * (q.x * q.y + q.w * q.z)).toFixed(5)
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
const near = (a, b, eps) => a.every((v, i) => Math.abs(v - b[i]) <= eps)
const PARIS = { lat: 48.8584, lon: 2.2945 }

for (const [device, w, h, finger] of [
  ['desktop', 1600, 900, false],
  ['phone', 390, 844, true],
]) {
  if (only && only !== device) continue
  await size(w, h, finger)
  await load()
  // Điện thoại: kéo ở mép trái, tránh thanh thời gian ở giữa.
  const at = { finger, cx: w / 2, cy: h * 0.5 }
  const vertical = finger ? { ...at, cx: 40 } : at
  const say = (name, ok, detail) => check(`${device}: ${name}`, ok, detail)

  // 1. Từ thiên hà, chưa cho phép vị trí → Hà Nội.
  await time('2026-12-20T14:00:00Z')
  const galaxyBefore = await pose()
  say('bấm được nút trên toolbar', await press(label('Ngắm trời từ mặt đất'), finger))
  await sleep(2500)
  let s = await sky()
  say('mặc định đứng ở Hà Nội', s.active && s.place.kind === 'default', s)
  await shot(`${device}-hanoi-night`)
  say('đêm trăng sáng vẫn thấy sao', (await starCount()) > 20, await starCount())
  say('chân trời thẳng', Math.abs(await roll()) < 1e-4, await roll())
  await setUi({ uiHidden: true })
  await shot(`${device}-hanoi-night-clean`)
  await setUi({ uiHidden: false })

  // Đêm hè không trăng, nhìn về tâm Ngân Hà (chòm Nhân Mã).
  await time('2026-08-12T15:30:00Z')
  await lookAt(200, 35)
  await shot(`${device}-milky-way`)
  const stars = await starCount()
  say('đêm không trăng thấy nhiều sao', stars > 150, stars)
  const milky = await bandMean(0.05, 0.6)
  await lookAt(20, 35)
  const away = await bandMean(0.05, 0.6)
  say('dải Ngân Hà sáng hơn vùng trời đối diện', milky[1] > away[1] + 4, { milky, away })
  await time('2026-12-20T14:00:00Z')
  await lookAt(180, 20)

  // 2. Nhìn quanh đủ vòng và ngửa tới thiên đỉnh.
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
  for (let i = 0; i < 8; i++) await drag(0, h * 0.45, vertical)
  await sleep(900)
  const top = await look()
  say('kéo xuống thì ngửa tới thiên đỉnh, không lật', Math.abs(top.alt - 90) < 0.1, top)
  await shot(`${device}-zenith`)
  await drag(w * 0.5, 0, at)
  await sleep(700)
  say('xoay được khi nhìn thẳng đỉnh đầu', Math.abs((await look()).az - top.az) > 10, await look())
  for (let i = 0; i < 12; i++) await drag(0, -h * 0.45, vertical)
  await sleep(900)
  say('cúi xuống có giới hạn', Math.abs((await look()).alt + 35) < 0.1, await look())
  await shot(`${device}-ground`)

  // 3. Phóng to / thu nhỏ.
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
  await sleep(1300)
  const home = await look()
  say(
    'R về hướng và góc mở ban đầu',
    Math.abs(home.alt - 20) < 0.2 && Math.abs(home.fov - fov0) < 0.3,
    home,
  )

  // 4. Ngày / đêm.
  say('bấm được "Tới ngày"', await press(byText('Tới ngày'), finger))
  await sleep(900)
  s = await sky()
  const skyMean = await bandMean(0.05, 0.3)
  say(
    'ban ngày trời xanh sáng',
    s.r.sunAlt > 10 && skyMean[2] > 110 && skyMean[2] > skyMean[0] + 20,
    { sunAlt: s.r.sunAlt, skyMean },
  )
  say('ban ngày không có sao', (await starCount()) < 5, await starCount())
  await shot(`${device}-day`)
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
      await ev(`Promise.all([import('/src/features/sky-view/astro/sky.ts'), import('/src/features/sky-view/astro/horizon.ts'), import('/src/engine/time/simClock.ts')]).then(([a, hz, c]) => {
      const st = a.computeSky(c.simClock.ms, 21.028, 105.852)
      const cam = __cosmos.get().camera, V = cam.position.constructor
      return import('/src/features/sky-view/site.ts').then((m) => {
        const q = cam.quaternion.clone(); m.skyFrame(q)
        const p = new V(...a.toLocal(st.moon.toSun, st.frame)).applyQuaternion(q).applyQuaternion(cam.quaternion.clone().invert())
        const l = Math.hypot(p.x, p.y); return { x: p.x / l, y: -p.y / l, fraction: st.moon.fraction }
      })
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

  // 6. Phím cũ không mở bảng ẩn.
  for (const c of ['KeyB', 'KeyG', 'KeyN', 'KeyV', 'KeyF', 'Slash'])
    await key(c, c === 'Slash' ? '/' : undefined)
  const ui = await ev(
    `Promise.all([import('/src/stores/useUiStore.ts'), import('/src/stores/useCinematicStore.ts')]).then(([u, c]) => ({ panel: u.useUiStore.getState().openPanel, cin: c.useCinematicStore.getState().active }))`,
  )
  say('phím cũ không mở bảng ẩn', ui.panel === null && !ui.cin && (await sky()).active, ui)

  // 7. ESC thoát: thiên hà như cũ.
  await key('Escape', 'Escape')
  await sleep(400)
  const galaxyAfter = await pose()
  say(
    'ESC thoát, thiên hà đúng góc nhìn cũ',
    !(await sky()).active &&
      near(galaxyAfter.q, galaxyBefore.q, 1e-3) &&
      near(galaxyAfter.p, galaxyBefore.p, 0.5) &&
      galaxyAfter.fov === galaxyBefore.fov,
    { galaxyBefore, galaxyAfter },
  )

  // 8. Hệ Mặt Trời: vào, tua nhanh, thoát bằng nút.
  await ev(`__cosmos.rig().focusSystemBody('jupiter'), 0`)
  await sleep(9000)
  await ev(
    `import('/src/stores/useAppStore.ts').then((m) => m.useAppStore.getState().updateSettings({ timeScale: 86400 })), 0`,
  )
  const sysBefore = await view()
  await press(label('Ngắm trời từ mặt đất'), finger)
  await sleep(800)
  const rate = () => ev(`__cosmos.settings().timeScale`)
  say('đang tua nhanh thì về tốc độ thật', (await rate()) === 1, await rate())
  say('bấm được nút Thoát', await press(byText('Thoát'), finger))
  await sleep(500)
  const sysAfter = await view()
  say(
    'thoát về đúng góc nhìn quanh Sao Mộc, trả lại tốc độ',
    !(await sky()).active &&
      sysAfter.anchor === 'jupiter' &&
      near(sysAfter.position, sysBefore.position, 1e-4) &&
      (await rate()) === 86400,
    { sysBefore, sysAfter },
  )
  await ev(
    `import('/src/stores/useAppStore.ts').then((m) => m.useAppStore.getState().updateSettings({ timeScale: 1 })), 0`,
  )

  // 9. Mặt đất Paris: nút "Ngắm trời" trên thanh mặt đất.
  await time('2026-12-20T21:00:00Z')
  await ev(
    `__cosmos.rig().setView({ scale: 'system', anchor: 'earth', position: [0, 0, 0.001], target: [0, 0, 0], surface: { lat: ${PARIS.lat}, lon: ${PARIS.lon}, range: 0.004, heading: 70, tilt: 60 } }, 0), 0`,
  )
  await until(`__cosmos.surface().grounded && Math.abs(__cosmos.surface().lat - 48.8) < 0.4`)
  await sleep(2500)
  await ev(
    `import('/src/stores/useSelectionStore.ts').then((m) => m.useSelectionStore.getState().select(null)), 0`,
  )
  await sleep(400)
  await shot(`${device}-paris-before`)
  const groundBefore = (await view()).surface
  say('bấm được "Ngắm trời" ở mặt đất', await press(byText('Ngắm trời'), finger))
  await sleep(1500)
  s = await sky()
  say(
    'đứng đúng điểm đang zoom, giữ hướng nhìn',
    s.active &&
      s.place.kind === 'spot' &&
      Math.abs(s.place.lat - groundBefore.lat) < 0.3 &&
      Math.abs((await look()).az - 70) < 2,
    { s, look: await look() },
  )
  await shot(`${device}-paris-sky`)

  // 10. Vị trí của tôi: giải thích, hỏi, chuyển chỗ; không lưu.
  say('bấm được "Vị trí của tôi"', await press(byText('Vị trí của tôi'), finger))
  say('có giải thích trước', await until(`!!${byText('Tiếp tục')}`, 3000))
  say('bấm được Tiếp tục', await press(byText('Tiếp tục'), finger))
  await until(
    `import('/src/stores/useSkyStore.ts').then((m) => m.useSkyStore.getState().place.kind === 'mine')`,
    8000,
  )
  await sleep(1200)
  s = await sky()
  say(
    'đứng tại vị trí giả lập, vẫn trong chế độ',
    s.active && s.place.kind === 'mine' && Math.abs(s.place.lat + 33.8688) < 1e-6,
    s,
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
  await press(byText('Thoát'), finger)
  await sleep(800)
  const groundAfter = (await view()).surface
  say(
    'thoát về đúng góc nhìn mặt đất',
    !!groundAfter &&
      near(
        [groundAfter.lat, groundAfter.lon, groundAfter.heading, groundAfter.tilt],
        [groundBefore.lat, groundBefore.lon, groundBefore.heading, groundBefore.tilt],
        0.5,
      ),
    { groundBefore, groundAfter },
  )

  // 11. Lệnh bay tới nơi khác tự thoát; H ẩn giao diện.
  await press(label('Ngắm trời từ mặt đất'), finger)
  await sleep(600)
  s = await sky()
  say('toolbar ưu tiên vị trí của tôi khi đã cho phép', s.active && s.place.kind === 'mine', s)
  await key('KeyH')
  const hidden = await ev(`document.querySelectorAll('section').length`)
  say('H ẩn thanh thông tin, vẫn ở chế độ', hidden === 0 && (await sky()).active, hidden)
  await key('KeyH')
  await ev(`__cosmos.rig().focusSystemBody('mars'), 0`)
  await sleep(300)
  say('bay tới nơi khác thì tự thoát', !(await sky()).active)
  await sleep(6000)

  // 12. Nhật thực toàn phần 12/08/2026 ở Tây Ban Nha và thời gian vẽ.
  if (!finger) {
    await ev(`__cosmos.rig().focusSystemBody('earth'), 0`)
    await sleep(5000)
    const solar = await ev(`__cosmos.benchmark(60, 3)`)
    await ev(
      `Promise.all([import('/src/stores/useSkyStore.ts'), import('/src/features/sky-view/index.ts')]).then(([m, f]) => { m.useSkyStore.getState().enter({ lat: 42.34, lon: -3.7, kind: 'spot' }); __cosmos.rig().enterSky({ frame: f.skyFrame, look: { az: 283, alt: 8 } }) }), 0`,
    )
    await time('2026-08-12T18:29:30Z')
    await sleep(800)
    s = await sky()
    say('Burgos lúc nhật thực: Mặt Trời còn trên chân trời', s.r.sunAlt > 5 && s.r.sunAlt < 12, s.r)
    await shot('desktop-eclipse')
    for (const [name, iso] of [
      ['sunset', '2026-12-20T16:50:00Z'],
      ['night', '2026-12-20T21:00:00Z'],
    ]) {
      await time(iso)
      await lookAt(name === 'sunset' ? 235 : 150, 25)
      await shot(`desktop-burgos-${name}`)
    }
    const skyCost = await ev(`__cosmos.benchmark(60, 3)`)
    say('vẽ không chậm hơn cảnh Hệ Mặt Trời', skyCost.msPerFrame <= solar.msPerFrame * 1.15 + 0.3, {
      solar,
      skyCost,
    })
    await key('Escape', 'Escape')
  }
}
check('không có lỗi console', errors.length === 0, errors.slice(0, 8))
console.log(failed ? `${failed} FAILED` : 'ALL PASS')
ws.close()
proc.kill()
process.exit(failed ? 1 : 0)
