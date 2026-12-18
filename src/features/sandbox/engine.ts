import { addBody, createState, step, totalEnergy, type Body, type NBodyState } from './physics'

/** Tin nhắn luồng chính → Worker. */
export type SandboxCommand =
  | { type: 'load'; bodies: Body[]; dt: number; softening: number; timeScale: number }
  | { type: 'add'; body: Body }
  | { type: 'run'; running: boolean }
  | { type: 'speed'; value: number }

/** Ảnh chụp gửi về luồng chính để vẽ. */
export interface SandboxFrame {
  type: 'frame'
  n: number
  t: number
  x: Float32Array
  y: Float32Array
  m: Float32Array
  /** |E − E₀| / |E₀| kể từ lần nạp/thêm vật thể gần nhất. */
  drift: number
  running: boolean
  /** Số bước tích phân trong lần cập nhật này (để theo dõi tải). */
  steps: number
}

/** Tối đa bước mỗi lần cập nhật — tránh "xoắn ốc chết" khi máy chậm. */
const MAX_STEPS_PER_TICK = 200
const ENERGY_EVERY_TICKS = 10

/**
 * Vòng mô phỏng (không phụ thuộc Worker để kiểm thử được): nhận lệnh, tiến thời gian theo đồng hồ
 * thực với bước cố định, tạo ảnh chụp.
 */
export class SandboxEngine {
  private state: NBodyState = createState([])
  private dt = 0.02
  private timeScale = 1
  private speed = 1
  private running = false
  private accumulator = 0
  private e0 = 0
  private drift = 0
  private ticks = 0

  handle(cmd: SandboxCommand): void {
    switch (cmd.type) {
      case 'load':
        this.state = createState(cmd.bodies, cmd.softening)
        this.dt = cmd.dt
        this.timeScale = cmd.timeScale
        this.accumulator = 0
        this.resetEnergy()
        break
      case 'add':
        if (addBody(this.state, cmd.body)) this.resetEnergy()
        break
      case 'run':
        this.running = cmd.running
        this.accumulator = 0
        break
      case 'speed':
        if (Number.isFinite(cmd.value) && cmd.value > 0) this.speed = Math.min(cmd.value, 16)
        break
    }
  }

  /** Tiến `elapsedSeconds` giây thực; trả về số bước đã chạy. */
  advance(elapsedSeconds: number): number {
    if (!this.running || this.state.n === 0) return 0
    this.accumulator += Math.min(elapsedSeconds, 0.25) * this.timeScale * this.speed
    let steps = 0
    while (this.accumulator >= this.dt * (1 - 1e-9) && steps < MAX_STEPS_PER_TICK) {
      step(this.state, this.dt)
      this.accumulator -= this.dt
      steps++
    }
    if (steps === MAX_STEPS_PER_TICK) this.accumulator = 0
    if (++this.ticks % ENERGY_EVERY_TICKS === 0) this.measureDrift()
    return steps
  }

  frame(steps = 0): SandboxFrame {
    const { n, x, y, m, t } = this.state
    return {
      type: 'frame',
      n,
      t,
      x: Float32Array.from(x.subarray(0, n)),
      y: Float32Array.from(y.subarray(0, n)),
      m: Float32Array.from(m.subarray(0, n)),
      drift: this.drift,
      running: this.running,
      steps,
    }
  }

  private resetEnergy() {
    this.e0 = totalEnergy(this.state)
    this.drift = 0
  }

  private measureDrift() {
    if (this.e0 === 0) return
    this.drift = Math.abs((totalEnergy(this.state) - this.e0) / this.e0)
  }
}
