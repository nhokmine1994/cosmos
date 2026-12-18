import { SandboxEngine, type SandboxCommand } from './engine'

/** Web Worker: chạy tích phân n-body, gửi ảnh chụp ~60 lần/giây về luồng chính. */
const engine = new SandboxEngine()
const TICK_MS = 16
let last = performance.now()

self.onmessage = (e: MessageEvent<SandboxCommand>) => {
  engine.handle(e.data)
  // Gửi ngay để giao diện cập nhật (vd. vật thể vừa thêm) cả khi đang tạm dừng.
  post(0)
}

function post(steps: number) {
  const f = engine.frame(steps)
  self.postMessage(f, { transfer: [f.x.buffer, f.y.buffer, f.m.buffer] })
}

setInterval(() => {
  const now = performance.now()
  const steps = engine.advance((now - last) / 1000)
  last = now
  if (steps > 0) post(steps)
}, TICK_MS)
