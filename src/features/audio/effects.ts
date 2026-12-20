import { FLIGHT_GAIN, SHUTTER_GAIN } from './config'
import { runningAudio } from './context'
import { createEffectsBus, playShutter, startFlight, type EffectsBus, type Voice } from './synth'

let bus: EffectsBus | null = null

function effectsBus(): EffectsBus | null {
  const ctx = runningAudio()
  if (!ctx) return null
  bus ??= createEffectsBus(ctx, ctx.destination)
  return bus
}

/** Tiếng chụp ảnh. */
export function playShutterSound() {
  const b = effectsBus()
  if (b) playShutter(b, SHUTTER_GAIN, b.ctx.currentTime + 0.01)
}

/** Chuyến bay ngắn hơn mức này (vd. giảm chuyển động: tới ngay) không có tiếng (ms). */
const FLIGHT_MIN_MS = 120
/** Không còn tin "đang bay" trong khoảng này thì coi như đã dừng (ms). */
const FLIGHT_SILENCE_MS = 500

/**
 * Tiếng bay theo nhịp báo của camera: mỗi frame đang bay gọi `beat`. Dựa vào nhịp thay vì cặp
 * bắt đầu / kết thúc nên cảnh 3D dừng giữa chừng (mở hộp cát, ẩn tab) thì tiếng cũng tự tắt.
 */
export class FlightSound {
  private voice: Voice | null = null
  private startedAt = 0
  private timer: ReturnType<typeof setTimeout> | undefined

  beat(now = performance.now()) {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.end(), FLIGHT_SILENCE_MS)
    if (this.startedAt === 0) this.startedAt = now
    if (this.voice || now - this.startedAt < FLIGHT_MIN_MS) return
    const b = effectsBus()
    if (b) this.voice = startFlight(b, FLIGHT_GAIN, b.ctx.currentTime)
  }

  end() {
    clearTimeout(this.timer)
    this.startedAt = 0
    if (this.voice && bus) this.voice.release(bus.ctx.currentTime)
    this.voice = null
  }
}
