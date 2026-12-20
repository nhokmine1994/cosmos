// Kiểm thử phần giới thiệu lần đầu trên Chrome headless (DevTools Protocol), với server `npm run dev`
// (cần window.__cosmos để đọc camera).
// node scripts/onboarding-e2e.mjs <chrome.exe> <thư mục profile tạm> <cổng debug> <url> [thư mục ảnh]
import { spawn } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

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

const CARD = `document.querySelector('[aria-labelledby="onboarding-title"]')`
const title = () => ev(`document.querySelector('#onboarding-title')?.textContent ?? null`)
const text = () => ev(`${CARD}?.innerText ?? ''`)
const view = () => ev(`window.__cosmos.rig().getView()`)
const click = (t) =>
  ev(
    `(() => { const b = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${JSON.stringify(t)}); b?.click(); return !!b })()`,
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
const session = () =>
  ev(
    `new Promise((r) => { const q = indexedDB.open('cosmos'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('cosmos-session'); g.onsuccess = () => r(g.result ?? null) } })`,
  )
async function until(expr, ms = 20000) {
  for (let i = 0; i < ms / 200; i++) {
    if (await ev(expr)) return true
    await sleep(200)
  }
  return false
}
async function goto() {
  navigating = true
  await send('Page.navigate', { url })
  await sleep(500)
  navigating = false
}
async function open(lang) {
  await goto()
  await until(`document.readyState === 'complete' && !!window.__cosmos`)
  await sleep(1200)
  if (lang) await click(lang)
  await click('CONTINUE WINDOWED')
}
/** Chờ camera đứng yên so với thiên thể đang nhìn (hành tinh vẫn trôi trên quỹ đạo). */
async function settle() {
  let last = null
  for (let i = 0; i < 60; i++) {
    const v = await ev(
      `(() => { const r = window.__cosmos.rig(), v = r.getView(), s = window.__cosmos.get(); return { key: r.scale() + (v.anchor ?? ''), p: v.position, cam: s.camera.position.toArray(), scale: v.scale } })()`,
    )
    // Đang bay thì getView là điểm đến → ở thang thiên hà so cả camera thật.
    const p = v.scale === 'galaxy' ? [...v.p, ...v.cam] : v.p
    const moved =
      last && last.key === v.key ? Math.max(...p.map((x, k) => Math.abs(x - last.p[k]))) : 1
    if (moved < 1e-6 * Math.max(1, len(p))) {
      // Trong hệ, getView khi đang bay đã là điểm đến: chờ hết chuyến bay (tối đa 4,5 giây).
      if (v.scale === 'system') await sleep(5000)
      return
    }
    last = { key: v.key, p }
    await sleep(500)
  }
}
const key = async (code, k, vk) => {
  const p = { code, key: k, windowsVirtualKeyCode: vk, text: k === 'Enter' ? '\r' : undefined }
  await send('Input.dispatchKeyEvent', { type: 'keyDown', ...p })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p })
}
const touch = (type, pts) =>
  send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) })
const fits = () =>
  ev(`(() => {
    const c = ${CARD}, r = c.getBoundingClientRect()
    const bs = [...c.querySelectorAll('button')].map((b) => b.getBoundingClientRect())
    const scroll = c.querySelector('[aria-live]')
    const clipped = [...c.querySelectorAll('button')].some((b) => b.scrollWidth > b.clientWidth)
    return {
      ok: !clipped && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
        // Vật thể ở giữa màn hình không bị thẻ che.
        && (r.top > innerHeight / 2 + 20 || r.right < innerWidth / 2 - 20)
        && bs.every((b) => b.height >= 44 && b.height < 50 && b.bottom <= innerHeight && b.right <= innerWidth)
        && document.documentElement.scrollWidth <= innerWidth && scroll.scrollWidth <= scroll.clientWidth,
      card: [r.left, r.top, r.right, r.bottom].map(Math.round),
      hidden: scroll.scrollHeight - scroll.clientHeight,
    }
  })()`)

const len = (p) => Math.hypot(...p)
const FACTS = `document.querySelector('button[aria-label^="Kiến thức nhanh:"], button[aria-label^="Quick facts:"]')`
const PANEL = `document.querySelector('section[aria-label="Kiến thức nhanh"], section[aria-label="Quick facts"]')`
const HINT = `[...document.querySelectorAll('[role=status] > span')].find((e) => /Kiến thức nhanh:|Quick facts:/.test(e.textContent))`
/** Nút ? trong phần giới thiệu: chỉ có ở chặng Hệ Mặt Trời, nổi, đúng góc, không bị thẻ che. */
async function checkFactsStop(name, i) {
  const s = await ev(`(() => {
    const b = ${FACTS}, c = ${CARD}, line = [...c.querySelectorAll('dd')].at(-1)
    const told = /kiến thức nhanh|quick facts/.test(line.textContent)
    if (!b) return { button: false, told }
    const r = b.getBoundingClientRect(), k = c.getBoundingClientRect(), l = line.getBoundingClientRect()
    const scroll = c.querySelector('[aria-live]').getBoundingClientRect()
    return {
      button: true, told, text: line.textContent, label: b.getAttribute('aria-label'),
      spotlight: !!b.parentElement.querySelector('[data-spotlight]'),
      corner: r.top < innerHeight / 2 ? 'top' : 'bottom',
      right: r.left > innerWidth / 2 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
      portrait: document.documentElement.dataset.layout === 'portrait',
      clear: r.right + 8 <= k.left || r.left - 8 >= k.right || r.bottom + 8 <= k.top || r.top - 8 >= k.bottom,
      tappable: b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)),
      lineVisible: l.bottom <= scroll.bottom + 1 && l.top >= scroll.top,
    }
  })()`)
  if (i !== 3) {
    if (s.button || s.told) check(`${name}: no ? button at stop ${i + 1}`, false, s)
    return
  }
  const corner = s.portrait ? /góc phải trên|top right/ : /góc phải dưới|bottom right/
  check(
    `${name}: ? button highlighted, line points to the right corner`,
    s.button &&
      s.told &&
      s.spotlight &&
      s.right &&
      s.clear &&
      s.tappable &&
      s.lineVisible &&
      (s.corner === 'top') === s.portrait &&
      corner.test(s.text) &&
      /Hệ Mặt Trời|Solar System/.test(s.label),
    s,
  )
}
/** Bấm thử nút ? giữa phần giới thiệu: bảng thay thẻ, đóng thì thẻ về đúng chặng. */
async function tryFacts(name) {
  const at = await title()
  await ev(`${FACTS}.click()`)
  await sleep(300)
  const open = (await ev(`!!${PANEL}`)) && !(await title())
  await shot(`${name}-facts-open`)
  await key('Escape', 'Escape', 27)
  await sleep(300)
  check(
    `${name}: ? opens facts, ESC returns to the same stop`,
    open && !(await ev(`!!${PANEL}`)) && (await title()) === at,
  )
}
const NAMES = ['milky-way', 'core', 'sun', 'solar-system', 'earth', 'saturn']
const ANCHORS = [null, null, null, 'sun', 'earth', 'saturn']

/** Chờ camera tới chặng `i` (trong hệ: đúng thiên thể làm tâm) rồi đứng yên. */
async function arrive(i) {
  const expected = ANCHORS[i]
  const ok = await until(
    `(() => { const v = window.__cosmos.rig().getView(); return ${expected ? `v.anchor === '${expected}'` : `v.scale === 'galaxy'`} })()`,
  )
  await settle()
  return ok
}

try {
  // ---- Máy tính, hồ sơ mới ----
  await size(1920, 1080, false)
  await open()
  check('card appears by itself after the intro flight', await until(`!!${CARD}`))
  check('toolbar hidden', !(await ev(`!!document.querySelector('nav')`)))
  for (let i = 0; i < 6; i++) {
    if (i) await key('Enter', 'Enter', 13)
    await sleep(300)
    const ok = await arrive(i)
    const v = await view()
    check(`stop ${i + 1} (${NAMES[i]}) reached with Enter`, ok, [
      await title(),
      v.anchor ?? v.position.map(Math.round),
    ])
    const f = await fits()
    check(`stop ${i + 1} fits 1920x1080`, f.ok && f.hidden <= 0, f.card)
    await checkFactsStop('desktop', i)
    if (i === 3) await tryFacts('desktop')
    await shot(`desktop-${i + 1}-${NAMES[i]}`)
  }
  check('no session saved during the tour', (await session()) === null)

  // Tải lại giữa chừng: hiện lại.
  await open('English')
  check('reload before finishing shows it again', await until(`!!${CARD}`))
  check('English', (await title()) === 'This is the Milky Way', await title())
  await shot('desktop-en')
  // Bấm nhanh: Tiếp ×4, Quay lại ×3 khi đang bay → chặng 2 (lõi).
  for (let i = 0; i < 4; i++) await click('Next')
  await sleep(1500)
  for (let i = 0; i < 3; i++) await click('Back')
  await sleep(300)
  await settle()
  let v = await view()
  check(
    'rapid next/back ends at the last chosen stop',
    v.scale === 'galaxy' && Math.hypot(...v.position) < 100,
    v.position.map(Math.round),
  )
  // Cầm lái trong lúc giới thiệu: xoay, zoom.
  const before = await view()
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: 900,
    y: 300,
    button: 'left',
    buttons: 1,
  })
  for (let i = 1; i <= 10; i++)
    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: 900 + i * 15,
      y: 300,
      button: 'left',
      buttons: 1,
    })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 1050, y: 300, button: 'left' })
  await settle()
  const rotated = await view()
  await send('Input.dispatchMouseEvent', {
    type: 'mouseWheel',
    x: 900,
    y: 300,
    deltaX: 0,
    deltaY: 600,
  })
  await settle()
  const zoomed = await view()
  check(
    'mouse rotates and zooms while the card is open',
    Math.abs(rotated.position[0] - before.position[0]) > 1 &&
      len(zoomed.position) > len(rotated.position) * 1.2,
  )
  // Phím mở bảng bị chặn; ESC bỏ qua.
  await key('Slash', '/', 191)
  await key('KeyN', 'n', 78)
  await key('KeyV', 'v', 86)
  await sleep(200)
  check('panel shortcuts ignored during the tour', !!(await title()))
  await key('Escape', 'Escape', 27)
  await sleep(300)
  check(
    'ESC skips, toolbar is back',
    !(await title()) && (await ev(`!!document.querySelector('nav')`)),
  )
  await sleep(4000)
  const saved = await session()
  check('session is saved again after the tour', saved?.camera?.scale === 'galaxy')

  // ---- Đã xem: không hiện nữa, câu hỏi khôi phục hiện; xem lại từ Cài đặt, Giới thiệu ----
  await open()
  await until(`!!document.querySelector('nav')`)
  await sleep(800)
  check('not shown again after skipping', !(await title()))
  check('restore prompt shown', await click('Restore'))
  await sleep(3000)
  await settle()
  for (const [label, name] of [
    ['Settings', 'Settings'],
    ['About & image credits', 'About'],
  ]) {
    await sleep(3500)
    const home = await view()
    const savedHome = await session()
    await ev(`document.querySelector('nav [aria-label="${label}"]').click()`)
    await sleep(300)
    await shot(`replay-from-${name}`)
    const visible = await ev(
      `(() => { const r = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Replay the tour')?.getBoundingClientRect(); return !!r && r.top >= 0 && r.bottom <= innerHeight })()`,
    )
    check(`replay button in ${name} is on screen`, visible)
    await click('Replay the tour')
    await sleep(300)
    for (let i = 0; i < 4; i++) await click('Next')
    await settle()
    await sleep(3500)
    check(
      `${name}: saved session untouched during replay`,
      JSON.stringify((await session()).camera) === JSON.stringify(savedHome.camera),
    )
    await click('Skip')
    await sleep(500)
    await settle()
    const back = await view()
    const d = len(back.position.map((p, i) => p - home.position[i]))
    check(`${name}: camera returns`, back.scale === home.scale && d < 0.5, d)
  }

  // ---- Điện thoại ----
  for (const [w, h] of [
    [375, 812],
    [812, 375],
    [320, 568],
    [568, 320],
    [768, 1024],
    [640, 800],
  ]) {
    await size(w, h, true)
    await goto()
    await ev(`localStorage.removeItem('cosmos-onboarding')`)
    await open(w === 375 ? 'Tiếng Việt' : undefined)
    if (!(await until(`!!${CARD}`))) check(`${w}x${h}: card`, false)
    for (let i = 0; i < 6; i++) {
      if (i) await ev(`[...${CARD}.querySelectorAll('button')].at(-1).click()`)
      await sleep(500)
      const ok = await arrive(i)
      const f = await fits()
      check(`${w}x${h} stop ${i + 1} reached, card fits`, ok && f.ok, f)
      await checkFactsStop(`${w}x${h}`, i)
      if (i === 3) await tryFacts(`${w}x${h}`)
      await shot(`${w}x${h}-${i + 1}`)
    }
    check(`${w}x${h}: touch hints`, /ngón|finger/i.test(await text()))
    if (w === 375 || w === 812) {
      const [x, y] = w === 375 ? [120, 200] : [520, 180]
      const a = await view()
      await touch('touchStart', [[x, y]])
      for (let i = 1; i <= 10; i++) await touch('touchMove', [[x + i * 10, y]])
      await touch('touchEnd', [])
      await settle()
      const b = await view()
      await touch('touchStart', [
        [x, y],
        [x + 60, y],
      ])
      for (let i = 1; i <= 10; i++)
        await touch('touchMove', [
          [x - i * 5, y],
          [x + 60 + i * 5, y],
        ])
      await touch('touchEnd', [])
      await settle()
      const c = await view()
      const angle = Math.abs(
        Math.atan2(a.position[0], a.position[2]) - Math.atan2(b.position[0], b.position[2]),
      )
      check(
        `${w}x${h}: 1 finger rotates, pinch zooms`,
        angle > 0.05 && len(c.position) < len(b.position) * 0.8,
        {
          angle: +angle.toFixed(2),
          zoom: +(len(b.position) / len(c.position)).toFixed(2),
        },
      )
    }
    await ev(`[...${CARD}.querySelectorAll('button')].at(-1).click()`)
    await sleep(600)
    check(
      `${w}x${h}: finishing shows the interface`,
      !(await title()) && (await ev(`!!document.querySelector('nav')`)),
    )
    await sleep(1500)
    check(`${w}x${h}: no extra hint after the tour`, !(await ev(`!!${HINT}`)))
  }

  // ---- Đã xem giới thiệu từ trước khi có nút ?: gợi ý ngắn một lần, không bật lại cả tour ----
  for (const [w, h, mobile] of [
    [1920, 1080, false],
    [375, 812, true],
    [812, 375, true],
  ]) {
    const name = `returning ${w}x${h}`
    await size(w, h, mobile)
    await goto()
    await ev(
      `localStorage.removeItem('cosmos-facts-hint'); localStorage.setItem('cosmos-touch-help', '1')`,
    )
    await open()
    await until(`!!document.querySelector('nav')`)
    const asked = await until(
      `!![...document.querySelectorAll('button')].find((b) => /^(Khôi phục|Restore)$/.test(b.textContent.trim()))`,
      3000,
    )
    if (asked) {
      await sleep(500)
      check(`${name}: hint waits for the restore prompt`, !(await ev(`!!${HINT}`)))
      if (!(await click('Bắt đầu mới'))) await click('Start fresh')
    }
    const shown = await until(`!!${HINT}`, 4000)
    await sleep(1200)
    const h1 = await ev(
      `(() => { const e = ${HINT}; if (!e) return null; const r = e.getBoundingClientRect(); return { in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, through: !e.contains(document.elementFromPoint(r.left + 20, r.top + 10)), box: [r.left, r.top, r.right, r.bottom].map(Math.round), text: e.textContent } })()`,
    )
    check(
      `${name}: short hint, no tour, does not block touches`,
      shown && !(await title()) && h1?.in && h1.through,
      h1,
    )
    await shot(`returning-${w}`)
    check(`${name}: hint goes away by itself`, await until(`!${HINT}`, 11000))
    await open()
    await until(`!!document.querySelector('nav')`)
    await ev(
      `import('/src/features/persistence/index.ts').then((m) => m.useSessionStore.getState().dismiss())`,
    )
    await sleep(2500)
    check(`${name}: hint shown only once`, !(await ev(`!!${HINT}`)) && !(await title()))
  }
} catch (e) {
  check('script ran to the end', false, String(e))
}
console.log('console errors:', errors.length ? errors : 'none')
console.log(failed === 0 && errors.length === 0 ? 'ALL PASS' : `SOME FAILED (${failed})`)
await send('Browser.close')
proc.kill()
process.exit(failed || errors.length ? 1 : 0)
