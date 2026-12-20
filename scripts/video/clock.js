// Chèn vào trang trước mọi script: đồng hồ của trang do record.mjs bước từng khung hình, nên video
// mượt đều dù chụp chậm hơn thời gian thực. Kèm con trỏ chuột, nhãn phím và màn kết (chỉ để quay).
;(() => {
  const perf = performance.now.bind(performance)
  const nativeRaf = window.requestAnimationFrame.bind(window)
  const NativeDate = Date
  // Giờ cố định 03:00 UTC của ngày quay: ban ngày ở Nhật Bản và Sydney (các đoạn Trái Đất).
  const epoch = new NativeDate().setUTCHours(3, 0, 0, 0)
  let now = perf()
  let live = true
  let nextId = 1
  const timers = new Map()
  let frames = new Map()
  const workers = new Set()

  performance.now = () => (live ? perf() : now)
  window.Date = class extends NativeDate {
    constructor(...a) {
      if (a.length) super(...a)
      else super(epoch + performance.now())
    }
    static now() {
      return Math.round(epoch + performance.now())
    }
  }
  const addTimer = (fn, ms, args, every) => {
    const id = nextId++
    timers.set(id, { fn, args, at: performance.now() + Math.max(0, ms || 0), every })
    return id
  }
  window.setTimeout = (fn, ms, ...args) => addTimer(fn, ms, args, 0)
  window.setInterval = (fn, ms, ...args) => addTimer(fn, ms, args, Math.max(1, ms || 0))
  window.clearTimeout = window.clearInterval = (id) => void timers.delete(id)
  window.requestAnimationFrame = (fn) => {
    const id = nextId++
    frames.set(id, fn)
    return id
  }
  window.cancelAnimationFrame = (id) => void frames.delete(id)

  // Web Worker (hộp cát): cùng đồng hồ với trang.
  const NativeWorker = window.Worker
  const workerClock = `
    let now = 0; const ticks = []
    performance.now = () => now
    self.setInterval = (fn) => ticks.push(fn)
    self.addEventListener('message', (e) => {
      if (e.data?.__tick === undefined) return
      e.stopImmediatePropagation()
      now += e.data.__tick
      for (const fn of ticks) fn()
    })`
  const blob = (code) => URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
  window.Worker = class extends NativeWorker {
    constructor(url, options) {
      const real = new URL(url, location.href).href
      super(
        blob(`import ${JSON.stringify(blob(workerClock))}\nimport ${JSON.stringify(real)}`),
        options,
      )
      workers.add(this)
    }
    terminate() {
      workers.delete(this)
      super.terminate()
    }
  }

  const run = (dt) => {
    for (;;) {
      let due = null
      for (const [id, t] of timers) if (t.at <= now && (!due || t.at < due[1].at)) due = [id, t]
      if (!due) break
      const [id, t] = due
      if (t.every) t.at = Math.max(t.at + t.every, now - t.every)
      else timers.delete(id)
      if (typeof t.fn === 'function') t.fn(...t.args)
    }
    const queue = frames
    frames = new Map()
    for (const fn of queue.values()) fn(now)
    if (live) return
    for (const w of workers) w.postMessage({ __tick: dt })
    for (const a of document.getAnimations()) {
      if (!a.__held) {
        a.__held = true
        a.pause()
        a.currentTime = 0
      }
      const end = a.effect.getComputedTiming().endTime
      const next = a.currentTime + dt
      if (next >= end) a.finish()
      else a.currentTime = next
    }
  }
  const loop = () => {
    if (!live) return
    const t = perf()
    const dt = t - now
    now = t
    run(dt)
    nativeRaf(loop)
  }
  nativeRaf(loop)

  const CREDITS =
    window.__videoLang === 'vi'
      ? `Ảnh vệ tinh: EOxCloudless 2024 by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024), CC BY-NC-SA 4.0<br>
          Địa hình: Mapzen Terrain Tiles · Quỹ đạo: NASA/JPL · Hệ hành tinh xa: NASA Exoplanet Archive · Lời đọc: giọng máy`
      : `Satellite imagery: EOxCloudless 2024 by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024), CC BY-NC-SA 4.0<br>
          Terrain: Mapzen Terrain Tiles · Orbits: NASA/JPL · Narration: synthetic voice`
  let layer = null
  const ui = () => {
    if (layer?.root.isConnected) return layer
    const root = document.createElement('div')
    root.style.cssText = 'position:fixed;inset:0;z-index:99999;pointer-events:none'
    root.innerHTML = `
      <div data-end style="position:absolute;inset:0;background:#000;opacity:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center">
        <div style="font-size:76px;font-weight:200;letter-spacing:.42em;text-indent:.42em">COSMOS</div>
        <div style="margin-top:26px;font-size:27px;font-weight:300;color:#ffffffb3">Explore the galaxy beyond your imagination.</div>
        <div style="position:absolute;bottom:56px;font-size:17px;line-height:1.7;color:#ffffff99">
          ${CREDITS}</div>
      </div>
      <div data-key style="position:absolute;right:48px;bottom:150px;opacity:0;font:600 30px ui-sans-serif,system-ui;color:#fff;background:#000c;border:2px solid #fff8;border-radius:12px;padding:10px 22px"></div>
      <div data-ring style="position:absolute;width:44px;height:44px;margin:-22px;border-radius:50%;border:3px solid #7dd3fc;opacity:0"></div>
      <svg data-cursor width="30" height="30" viewBox="0 0 24 24" style="position:absolute;filter:drop-shadow(0 1px 3px #000)"><path d="M4 2l15 11.5-6.6 1L16 22l-3 1.3-3.5-7.4L4 20z" fill="#fff" stroke="#000" stroke-width="1.2"/></svg>`
    document.body.append(root)
    const q = (n) => root.querySelector(`[data-${n}]`)
    layer = { root, cursor: q('cursor'), ring: q('ring'), key: q('key'), end: q('end') }
    return layer
  }
  window.__clock = {
    freeze() {
      now = perf()
      live = false
    },
    step(dt, s) {
      now += dt
      run(dt)
      const l = ui()
      l.cursor.style.transform = `translate(${s.x - 4}px,${s.y - 2}px)`
      l.cursor.style.opacity = s.cursor
      l.ring.style.transform = `translate(${s.x}px,${s.y}px) scale(${s.down ? 0.75 : 1 + (1 - s.ring) * 0.6})`
      l.ring.style.opacity = s.down ? 1 : s.ring
      l.key.style.opacity = s.keyAlpha
      if (s.key) l.key.textContent = s.key
      l.end.style.opacity = s.end
    },
  }
})()
