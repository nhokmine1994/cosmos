// Kiểm thử lưu/khôi phục/nhập của COSMOS trên Chrome hoặc Edge headless qua DevTools Protocol.
// node scripts/persistence-e2e.mjs <chrome-or-edge.exe> <thư mục profile tạm> <cổng debug> <url> tests/fixtures/cosmos-export.json tests/fixtures/cosmos-export-v2.json
// File v1: không có đối tượng tự tạo. File v2 (Phase 6): có sao / hành tinh tự tạo, phiên ở trong hệ sao tự tạo.
// Chạy với bản build đang phục vụ (vd. `npm run preview`). Firefox không hỗ trợ DevTools Protocol: thử tay.
import { spawn } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'

const [, , exe, profile, port, url, exportPath, exportV2Path] = process.argv
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const errors = []
/** Bước đang chạy — gắn vào lỗi console để biết lỗi xuất hiện ở đâu. */
let step = 'start'

function launch(dir) {
  rmSync(dir, { recursive: true, force: true })
  return spawn(
    exe,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${dir}`,
      '--window-size=1280,800',
      '--no-first-run',
      '--no-default-browser-check',
      '--enable-unsafe-swiftshader',
      'about:blank',
    ],
    { stdio: 'ignore' },
  )
}

/** Đợi trình duyệt cũ đóng hẳn (cổng debug được nhả) — Edge đóng chậm, dễ nối nhầm vào phiên cũ. */
async function stop(proc) {
  // Edge: tiến trình khởi chạy thoát sớm, kill không đóng trình duyệt → đóng qua DevTools.
  try {
    const { webSocketDebuggerUrl } = await (
      await fetch(`http://127.0.0.1:${port}/json/version`)
    ).json()
    const ws = new WebSocket(webSocketDebuggerUrl)
    await new Promise((r) => ws.addEventListener('open', r, { once: true }))
    ws.send(JSON.stringify({ id: 1, method: 'Browser.close' }))
  } catch {}
  proc.kill()
  for (let i = 0; i < 80; i++) {
    try {
      await fetch(`http://127.0.0.1:${port}/json/version`)
    } catch {
      return
    }
    await sleep(250)
  }
}

async function connect() {
  let list
  for (let i = 0; i < 60; i++) {
    try {
      list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
      if (list.some((t) => t.type === 'page')) break
    } catch {}
    await sleep(250)
  }
  const page = list.find((t) => t.type === 'page')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  let id = 0
  const pending = new Map()
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m)
      pending.delete(m.id)
    }
    if (m.method === 'Runtime.exceptionThrown')
      errors.push(`[${step}] exception: ` + m.params.exceptionDetails.exception?.description)
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
      errors.push(
        `[${step}] console.error: ` + m.params.args.map((a) => a.value ?? a.description).join(' '),
      )
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
      errors.push(`[${step}] log: ` + m.params.entry.text + ' ' + (m.params.entry.url ?? ''))
  })
  const send = (method, params = {}) =>
    new Promise((r) => {
      const n = ++id
      pending.set(n, r)
      ws.send(JSON.stringify({ id: n, method, params }))
    })
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Log.enable')
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (r.result?.exceptionDetails)
      throw new Error(r.result.exceptionDetails.exception?.description)
    return r.result?.result?.value
  }
  return { send, evaluate, close: () => ws.close() }
}

const HELPERS = `
window.__t = {
  btn: (t) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === t),
  label: (l) => document.querySelector('[aria-label^="' + l + '"]'),
  idb: (key) => new Promise((r) => { const q = indexedDB.open('cosmos'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get(key); g.onsuccess = () => r(g.result ?? null) } }),
  date: () => document.body.innerText.match(/\\d\\d\\/\\d\\d\\/\\d{4} · \\d\\d:\\d\\d UTC/)?.[0] ?? null,
  search: async (q) => {
    __t.label('Tìm kiếm').click()
    await new Promise((r) => setTimeout(r, 300))
    const input = document.activeElement
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, q)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 300))
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  },
}
true`

async function open(cdp) {
  step = `open (after: ${step})`
  await cdp.send('Page.navigate', { url })
  await sleep(3000)
  await cdp.evaluate(HELPERS)
  // Hồ sơ mới: bỏ phần giới thiệu lần đầu (thử riêng ở onboarding-e2e.mjs).
  await cdp.evaluate(`localStorage.setItem('cosmos-onboarding', '1')`)
  await cdp.evaluate(`__t.btn('CONTINUE WINDOWED').click()`)
  await sleep(8000)
  await cdp.evaluate(HELPERS)
}

const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
function compare(tag, before, after) {
  step = `after ${tag}`
  const camDiff = dist(before.camera.position, after.camera.position)
  const ok =
    camDiff < 1e-9 &&
    before.camera.scale === after.camera.scale &&
    (before.camera.host ?? 'sun') === (after.camera.host ?? 'sun') &&
    (before.camera.anchor ?? '') === (after.camera.anchor ?? '') &&
    Math.abs(before.simTimeMs - after.simTimeMs) < 1 &&
    before.timeScale === after.timeScale &&
    before.playing === after.playing &&
    before.selectedId === after.selectedId
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${tag}`,
    JSON.stringify({
      camDiff,
      scale: after.camera.scale,
      host: after.camera.host,
      anchor: after.camera.anchor,
      sel: after.selectedId,
      dt: after.simTimeMs - before.simTimeMs,
    }),
  )
  return ok
}

async function restoreFlow() {
  const proc = launch(profile + '-a')
  const cdp = await connect()
  let ok = true
  try {
    await open(cdp)
    const ua = await cdp.evaluate('navigator.userAgent')
    console.log('UA', ua)
    // Phiên trong hệ: Sao Mộc, 1 tháng/s, rồi dừng.
    await cdp.evaluate(`__t.search('jupiter')`)
    await sleep(13000)
    await cdp.evaluate(`__t.btn('1 tháng/s').click()`)
    await sleep(1500)
    await cdp.evaluate(`__t.label('Tạm dừng').click()`)
    await sleep(4500)
    const a = await cdp.evaluate(`__t.idb('cosmos-session')`)
    const dateA = await cdp.evaluate(`__t.date()`)
    await open(cdp)
    const asked = await cdp.evaluate(`!!__t.btn('Khôi phục')`)
    console.log(asked ? 'PASS restore prompt shown' : 'FAIL restore prompt missing')
    ok &&= asked
    await cdp.evaluate(`__t.btn('Khôi phục').click()`)
    await sleep(9000)
    const dateB = await cdp.evaluate(`__t.date()`)
    await sleep(4000)
    const b = await cdp.evaluate(`__t.idb('cosmos-session')`)
    ok &&= compare('system session restore', a, b)
    console.log(dateA === dateB ? 'PASS' : 'FAIL', 'timeline date', dateA, dateB)
    ok &&= dateA === dateB
    // Phiên ở thang thiên hà: bay ra Sirius.
    await cdp.evaluate(`__t.search('sirius')`)
    await sleep(14000)
    const c = await cdp.evaluate(`__t.idb('cosmos-session')`)
    await open(cdp)
    await cdp.evaluate(`__t.btn('Khôi phục').click()`)
    await sleep(9000)
    await sleep(4000)
    const d = await cdp.evaluate(`__t.idb('cosmos-session')`)
    ok &&= compare('galaxy session restore', c, d)
  } finally {
    cdp.close()
    await stop(proc)
  }
  return ok
}

async function importFlow(path, suffix) {
  const proc = launch(profile + suffix)
  const cdp = await connect()
  let ok = true
  const text = readFileSync(path, 'utf8')
  const file = JSON.parse(text)
  try {
    await open(cdp)
    await cdp.evaluate(`__t.label('Đã lưu').click()`)
    await sleep(500)
    await cdp.evaluate(`(() => {
      const f = new File([${JSON.stringify(text)}], 'cosmos.json', { type: 'application/json' })
      const input = document.querySelector('section[aria-label="Đã lưu"] input[type=file]')
      const dt = new DataTransfer(); dt.items.add(f); input.files = dt.files
      input.dispatchEvent(new Event('change', { bubbles: true }))
      return true })()`)
    await sleep(15000)
    await sleep(4000)
    const s = await cdp.evaluate(`__t.idb('cosmos-session')`)
    ok &&= compare(`import v${file.version} from file (fresh profile)`, file.session, s)
    const lib = JSON.parse(await cdp.evaluate(`__t.idb('cosmos-library')`)).state
    const libOk =
      JSON.stringify(lib.bookmarks) === JSON.stringify(file.library.bookmarks) &&
      lib.views.length === file.library.views.length &&
      lib.views[0].name === file.library.views[0].name
    console.log(
      libOk ? 'PASS' : 'FAIL',
      'library imported',
      JSON.stringify({ bookmarks: lib.bookmarks, views: lib.views.map((v) => v.name) }),
    )
    ok &&= libOk
    const app = JSON.parse(await cdp.evaluate(`__t.idb('cosmos-app')`)).state.settings
    const setOk = app.sizeScale === file.settings.sizeScale && app.quality === file.settings.quality
    console.log(
      setOk ? 'PASS' : 'FAIL',
      'settings imported',
      JSON.stringify({ sizeScale: app.sizeScale, quality: app.quality }),
    )
    ok &&= setOk
    if (file.creations) ok &&= await checkCreations(cdp, file)
  } finally {
    cdp.close()
    await stop(proc)
  }
  return ok
}

/** v2: đối tượng tự tạo được lưu, hoàn tác được; tải lại → khôi phục phiên trong hệ sao tự tạo. */
async function checkCreations(cdp, file) {
  const stored = JSON.parse(await cdp.evaluate(`__t.idb('cosmos-creations')`)).state.objects
  const ids = (list) => list.map((o) => o.id).join(',')
  const savedOk = ids(stored) === ids(file.creations)
  console.log(savedOk ? 'PASS' : 'FAIL', 'creations imported', ids(stored))
  const labelOk = await cdp.evaluate(
    `document.body.innerText.includes(${JSON.stringify(file.creations[1].name)})`,
  )
  console.log(labelOk ? 'PASS' : 'FAIL', 'created planet shown (label / inspector)')
  const before = await cdp.evaluate(`__t.idb('cosmos-session')`)
  await open(cdp)
  await cdp.evaluate(`__t.btn('Khôi phục').click()`)
  await sleep(13000)
  const after = await cdp.evaluate(`__t.idb('cosmos-session')`)
  const restoreOk = compare('restore session inside created system', before, after)
  return savedOk && labelOk && restoreOk
}

const a = await restoreFlow()
const b = await importFlow(exportPath, '-b')
const c = exportV2Path ? await importFlow(exportV2Path, '-c') : true
console.log('console errors:', errors.length ? errors : 'none')
console.log(a && b && c && errors.length === 0 ? 'ALL PASS' : 'SOME FAILED')
process.exit(0)
