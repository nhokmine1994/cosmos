// Kiểm thử camera xoay 360° (chuột, phím, cảm ứng; thiên hà, Hệ Mặt Trời, hành tinh, hệ xa, mặt đất) trên Chrome
// headless (DevTools Protocol), với server `npm run dev` (cần window.__cosmos và nạp module nguồn).
// node scripts/camera360-e2e.mjs <chrome.exe> <thư mục profile tạm> <cổng debug> <url> [thư mục ảnh] [desktop|phone]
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

// Ghi hướng camera mỗi frame: bước quay lớn nhất và dải cao độ (y của trục +Z: 1 = ngay trên, -1 = ngay dưới).
const REC = `(() => {
  const rec = (window.__rec = { on: false })
  rec.start = () => Object.assign(rec, { on: true, prev: null, step: 0, rate: 0, n: 0, min: 1, max: -1, flips: 0, up: null, t: 0 })
  const loop = (t) => {
    requestAnimationFrame(loop)
    if (!rec.on || !window.__cosmos) return
    const q = window.__cosmos.get().camera.quaternion.clone()
    if (rec.prev) {
      const a = rec.prev.angleTo(q)
      rec.step = Math.max(rec.step, a)
      rec.rate = Math.max(rec.rate, a / Math.max(0.008, (t - rec.t) / 1000))
    }
    const z = 2 * (q.y * q.z - q.w * q.x)
    rec.min = Math.min(rec.min, z); rec.max = Math.max(rec.max, z)
    rec.prev = q; rec.t = t; rec.n++
  }
  requestAnimationFrame(loop)
})()`
await send('Page.addScriptToEvaluateOnNewDocument', { source: REC })
// Vài sự kiện chạm gần nhất, để biết vì sao một lần kéo không ăn.
await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__pe = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel']) window.addEventListener(t, (e) => { __pe.push(t + ':' + e.pointerId + ':' + e.target.tagName + '.' + String(e.target.className).slice(0, 40)); if (__pe.length > 12) __pe.shift() }, true)`,
})
const start = () => ev('__rec.start(), 0')
const stop = () =>
  ev(
    `(() => { __rec.on = false; const r = (v) => +v.toFixed(3); return { frames: __rec.n, step: r(__rec.step), rate: r(__rec.rate), min: r(__rec.min), max: r(__rec.max) } })()`,
  )
const pose = () =>
  ev(`(() => {
    const q = __cosmos.get().camera.quaternion
    return { under: +(2 * (q.y * q.z - q.w * q.x)).toFixed(3), up: +(1 - 2 * (q.x * q.x + q.z * q.z)).toFixed(3), right: +(2 * (q.x * q.y + q.w * q.z)).toFixed(3) }
  })()`)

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
/** Kéo nhiều đoạn (như tay thật: kéo hết màn hình, nhấc, kéo tiếp). */
async function drag(dx, dy, { finger = false, times = 1, cx, cy } = {}) {
  const n = 24
  for (let k = 0; k < times; k++) {
    const x = cx - dx / 2
    const y = cy - dy / 2
    if (finger) await touch('touchStart', [[x, y]])
    else await mouse('mousePressed', x, y)
    for (let i = 1; i <= n; i++) {
      const p = [x + (dx * i) / n, y + (dy * i) / n]
      if (finger) await touch('touchMove', [p])
      else await mouse('mouseMoved', ...p)
      await sleep(12)
    }
    if (finger) await touch('touchEnd', [])
    else await mouse('mouseReleased', cx + dx / 2, cy + dy / 2)
  }
}
const hold = async (code, ms) => {
  const key = code.slice(3).toLowerCase()
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key })
  await sleep(ms)
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key })
}
const settled = async () => {
  await until(
    `new Promise((r) => { let n = 0; import('/src/engine/camera/index.ts').then((m) => { const off = m.onFlightFrame((f) => { if (f) n++ }); setTimeout(() => { off(); r(n === 0) }, 400) }) })`,
    40000,
  )
  await sleep(1500)
}
/** Tỉ lệ ô lưới (16 × 9) có ít nhất một điểm sáng trên ảnh chụp. */
async function starCoverage() {
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 })
  return ev(`(async () => {
    const img = new Image(); img.src = 'data:image/jpeg;base64,${r.result.data}'; await img.decode()
    const c = new OffscreenCanvas(img.width, img.height).getContext('2d'); c.drawImage(img, 0, 0)
    let lit = 0
    for (let j = 0; j < 9; j++) for (let i = 0; i < 16; i++) {
      const w = Math.floor(img.width / 16), h = Math.floor(img.height / 9)
      const d = c.getImageData(i * w, j * h, w, h).data
      for (let k = 0; k < d.length; k += 4) if (Math.max(d[k], d[k + 1], d[k + 2]) > 60) { lit++; break }
    }
    return +(lit / 144).toFixed(2)
  })()`)
}
async function load() {
  navigating = true
  await send('Page.navigate', { url })
  await sleep(500)
  navigating = false
  await until(`document.readyState === 'complete' && !!window.__cosmos`)
  await ev(
    `localStorage.setItem('cosmos-onboarding', '1'), localStorage.setItem('cosmos-facts-hint', '1'), 0`,
  )
  await until(`!!${byText('CONTINUE WINDOWED')}`)
  await sleep(1000)
  await ev(`${byText('CONTINUE WINDOWED')}.click()`)
  await settled()
}

/** Đóng thẻ thông tin / menu: trên điện thoại chúng che nửa màn hình, ngón tay sẽ chạm vào thẻ. */
const clear = () =>
  call(
    '/src/stores/useSelectionStore.ts',
    `const s = m.useSelectionStore.getState(); s.closeContextMenu(); s.select(null)`,
  )
const PLACES = [
  ['galaxy', null],
  ['solar-system', `__cosmos.rig().focusSystemBody('sun', 30)`],
  ['jupiter', `__cosmos.rig().focusSystemBody('jupiter')`],
  [
    'exo-system',
    `Promise.all([import('/src/app/navigation.ts'), import('/src/features/exoplanets/model.ts')]).then(([n, m]) => { const s = m.EXO_SYSTEMS.find((x) => x.planets.length >= 7); n.focusAny(s.id) }), 0`,
  ],
  [
    'exo-planet',
    `Promise.all([import('/src/app/navigation.ts'), import('/src/features/exoplanets/model.ts')]).then(([n, m]) => { const s = m.EXO_SYSTEMS.find((x) => x.planets.length >= 7); n.focusAny(s.planets[3].id) }), 0`,
  ],
]
for (const [device, w, h, finger] of [
  ['desktop', 1600, 900, false],
  ['phone', 390, 844, true],
]) {
  if (only && only !== device) continue
  await size(w, h, finger)
  await load()
  const at = { finger, cx: w / 2, cy: h * 0.45 }
  const span = Math.min(h * 0.5, 420)
  const loops = Math.ceil((2 * Math.PI) / 0.0032 / span) + 1
  for (const [place, go] of PLACES) {
    if (go) {
      await ev(`${go}, 0`)
      await sleep(500)
      await settled()
    }
    const name = `${device} ${place}`
    const host = await ev(
      `__cosmos.system().viewpoint.active ? __cosmos.system().viewpoint.host : 'galaxy'`,
    )
    check(
      `${name}: đúng nơi`,
      place === 'galaxy'
        ? host === 'galaxy'
        : place.startsWith('exo')
          ? !['sun', 'galaxy'].includes(host)
          : host === 'sun',
      host,
    )
    await clear()
    const from = await pose()
    await start()
    await drag(0, span, { ...at, times: loops })
    await sleep(600)
    const down = await stop()
    check(`${name}: kéo dọc đi trọn vòng qua hai cực`, down.max > 0.99 && down.min < -0.99, {
      from,
      ...down,
    })
    check(`${name}: không giật`, down.step < 0.35, down.step)
    // Dừng ở phía dưới, nhìn ngược lên.
    for (let i = 0; i < 60; i++) {
      const p = await pose()
      if (p.under < -0.55 && p.under > -0.9 && p.up > 0) break
      await clear()
      await drag(0, -40, at)
      await sleep(350)
    }
    const under = await pose()
    if (under.under > -0.5) {
      await shot(`${device}-${place}-stuck`)
      console.log(
        'STUCK',
        await ev('__pe.join(" ")'),
        await ev(
          `JSON.stringify([0.3, 0.4, 0.45, 0.5, 0.6].map((f) => { const e = document.elementFromPoint(innerWidth / 2, innerHeight * f); return e.tagName + '.' + String(e.className).slice(0, 80) + '|' + (e.closest('[role]')?.getAttribute('role') ?? '') }))`,
        ),
      )
    }
    check(
      `${name}: đứng dưới nhìn lên, chân trời thẳng`,
      under.under < -0.5 && under.up > 0 && Math.abs(under.right) < 0.03,
      under,
    )
    await ev(
      `import('/src/stores/useUiStore.ts').then((m) => m.useUiStore.setState({ uiHidden: true })), 0`,
    )
    await sleep(300)
    const cover = await starCoverage()
    check(`${name}: trời đầy sao khi nhìn từ dưới`, cover > 0.85, cover)
    await shot(`${device}-${place}-under`)
    await ev(
      `import('/src/stores/useUiStore.ts').then((m) => m.useUiStore.setState({ uiHidden: false })), 0`,
    )
    await start()
    await drag(Math.min(w * 0.6, 500), 0, { ...at, times: 3 })
    await sleep(500)
    const side = await stop()
    check(`${name}: kéo ngang giữ độ cao`, side.max - side.min < 0.03, side)
    if (!finger) {
      await start()
      await hold('KeyQ', 6500)
      await sleep(500)
      const keys = await stop()
      check(
        `${name}: phím Q đi trọn vòng`,
        keys.max > 0.99 && keys.min < -0.99 && keys.step < 0.35,
        keys,
      )
    }
    // Đang lộn ngược thì bay đi: không được lật đột ngột, tới nơi chân trời thẳng.
    for (let i = 0; i < 60 && (await pose()).up > -0.5; i++) await drag(0, 60, at)
    await sleep(1200)
    const flipped = await pose()
    await start()
    if (place === 'galaxy')
      await ev(`__cosmos.rig().flyTo({ position: [0, 420, 640], target: [0, 0, 0] }, 2.5), 0`)
    else await ev(`${go}, 0`)
    await sleep(400)
    await settled()
    const fly = await stop()
    const end = await pose()
    check(
      `${name}: bay đi khi đang lộn ngược quay mượt về thẳng`,
      flipped.up < -0.4 && fly.step < 0.6 && end.up > 0 && Math.abs(end.right) < 0.02,
      { flipped, end, ...fly },
    )
  }
  if (!finger) {
    // Top / Side từ tư thế lộn ngược; đổi thang bằng con lăn khi đang lộn ngược.
    const mode = (m) =>
      call('/src/stores/useAppStore.ts', `m.useAppStore.getState().setCameraMode(${J(m)})`)
    for (let i = 0; i < 60 && (await pose()).up > -0.5; i++) await drag(0, 60, at)
    await start()
    await mode('side')
    await sleep(1800)
    const s = await pose()
    check('Side từ tư thế lộn ngược', Math.abs(s.under) < 0.01 && s.up > 0.99, {
      ...s,
      ...(await stop()),
    })
    await mode('top')
    await sleep(1800)
    const t = await pose()
    check('Top', t.under > 0.999, t)
    await mode('orbit')
    await ev(`__cosmos.rig().focusSystemBody('sun', 30), 0`)
    await sleep(500)
    await settled()
    for (let i = 0; i < 60 && (await pose()).up > -0.5; i++) await drag(0, 60, at)
    await sleep(1200)
    const before = await pose()
    await start()
    for (let i = 0; i < 160 && (await ev(`__cosmos.rig().scale()`)) === 'system'; i++) {
      await send('Input.dispatchMouseEvent', {
        type: 'mouseWheel',
        x: at.cx,
        y: at.cy,
        deltaX: 0,
        deltaY: 200,
      })
      await sleep(30)
    }
    await sleep(1500)
    const out = await stop()
    const after = await pose()
    check(
      'lăn ra thiên hà khi đang lộn ngược: giữ nguyên hướng',
      (await ev(`__cosmos.rig().scale()`)) === 'galaxy' &&
        out.step < 0.05 &&
        Math.abs(after.up - before.up) < 0.02,
      { before, after, ...out },
    )
  }
  // Sát mặt Trái Đất: giữ giới hạn, không chui xuống đất.
  await ev(
    `__cosmos.rig().setView({ scale: 'system', anchor: 'earth', position: [0, 0, 0.001], target: [0, 0, 0], surface: { lat: 27.98, lon: 86.92, range: 0.004, heading: 0, tilt: 60 } }, 0), 0`,
  )
  await until(`__cosmos.surface().grounded`, 20000)
  await sleep(3000)
  await clear()
  const low = []
  // Nghiêng quá 82° là ngửa lên trời (xem sky-view-e2e), nên cần hai lần để xuống lại hẳn.
  for (const dy of [-1, 1, 1]) {
    if (finger)
      for (let k = 0; k < 3; k++) {
        const y = h * 0.45
        await touch('touchStart', [
          [150, y],
          [240, y],
        ])
        for (let i = 1; i <= 20; i++) {
          await touch('touchMove', [
            [150, y + dy * i * 10],
            [240, y + dy * i * 10],
          ])
          await sleep(15)
        }
        await touch('touchEnd', [])
      }
    else {
      await mouse('mousePressed', at.cx, at.cy, 'right')
      for (let i = 1; i <= 30; i++) {
        await mouse('mouseMoved', at.cx, at.cy + dy * i * 12, 'right')
        await sleep(15)
      }
      await mouse('mouseReleased', at.cx, at.cy, 'right')
    }
    await sleep(1200)
    low.push(
      await ev(
        `(() => { const s = __cosmos.surface(); return { tilt: +s.tilt.toFixed(1), alt: +s.altitudeKm.toFixed(2), grounded: s.grounded } })()`,
      ),
    )
  }
  check(
    `${device} mặt đất: vẫn giới hạn góc nghiêng 0–82°`,
    low.every((s) => s.grounded && s.tilt >= -0.1 && s.tilt <= 82.1) &&
      Math.abs(low[0].tilt - low[2].tilt) > 40,
    low,
  )
  await shot(`${device}-ground`)
}
check('không có lỗi console', errors.length === 0, errors.slice(0, 8))
console.log(failed ? `${failed} FAILED` : 'ALL PASS')
ws.close()
proc.kill()
process.exit(failed ? 1 : 0)
