/**
 * Các âm hiệu ứng tổng hợp bằng Web Audio, tiếng chọn và bay cùng giọng Mi giáng trưởng với nhạc nền nên phát chồng
 * lên nhạc vẫn hoà. Nhận `BaseAudioContext` để kiểm được bằng OfflineAudioContext.
 */

const EB2 = 77.78
const BB2 = 116.54
const EB3 = 155.56
const BB3 = 233.08
const EB4 = 311.13
const G4 = 392
const BB4 = 466.16

/** Độ dài đuôi vang (giây). */
const REVERB_SECONDS = 2.6
const NOISE_SECONDS = 5

/** Đầu ra chung của hiệu ứng: đường khô + đường vang. */
export interface EffectsBus {
  ctx: BaseAudioContext
  dry: AudioNode
  wet: AudioNode
  noise: AudioBuffer
}

export interface Voice {
  /** Tắt dần từ thời điểm `at`, rồi tự dọn. Gọi nhiều lần vô hại. */
  release: (at: number) => void
}

/** Đáp ứng xung của một không gian rất rộng: nhiễu tắt dần, càng về cuối càng trầm. */
function spaceImpulse(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * REVERB_SECONDS)
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    let low = 0
    for (let i = 0; i < length; i++) {
      const t = i / length
      low += (Math.random() * 2 - 1 - low) * (0.5 - 0.44 * t)
      // Vào sau ~30 ms: cảm giác vách ở rất xa.
      data[i] = low * Math.min(1, i / (0.03 * ctx.sampleRate)) * (1 - t) * Math.exp(-4.5 * t)
    }
  }
  return buffer
}

/** Nhiễu hồng nhạt, lặp không nghe mối nối (đầu và cuối hoà vào nhau). */
function windNoise(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * NOISE_SECONDS)
  const fade = Math.floor(ctx.sampleRate * 0.5)
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const raw = new Float32Array(length + fade)
    let low = 0
    for (let i = 0; i < raw.length; i++) {
      low += (Math.random() * 2 - 1 - low) * 0.12
      raw[i] = low * 2
    }
    const data = buffer.getChannelData(c)
    data.set(raw.subarray(0, length))
    for (let i = 0; i < fade; i++) {
      const k = (i / fade) * (Math.PI / 2)
      data[i] = raw[i] * Math.sin(k) + raw[length + i] * Math.cos(k)
    }
  }
  return buffer
}

export function createEffectsBus(ctx: BaseAudioContext, out: AudioNode): EffectsBus {
  const reverb = ctx.createConvolver()
  reverb.buffer = spaceImpulse(ctx)
  reverb.connect(out)
  return { ctx, dry: out, wet: reverb, noise: windNoise(ctx) }
}

/** Nút gộp của một âm: ra cả đường khô và đường vang. */
function voiceOutput(bus: EffectsBus, gain: number, dry: number, wet: number) {
  const { ctx } = bus
  const out = ctx.createGain()
  out.gain.value = gain
  const d = ctx.createGain()
  const w = ctx.createGain()
  d.gain.value = dry
  w.gain.value = wet
  out.connect(d).connect(bus.dry)
  out.connect(w).connect(bus.wet)
  return {
    out,
    dispose: () => {
      out.disconnect()
      d.disconnect()
      w.disconnect()
    },
  }
}

/** Ba nốt chuông mềm đi lên trên một nền trầm: [tần số, trễ (giây), độ lớn, trái/phải]. */
const SELECT_NOTES = [
  [BB3, 0, 0.8, -0.25],
  [EB4, 0.17, 0.75, 0.2],
  [G4, 0.38, 0.6, 0],
] as const

/** "Chọn hành tinh": du dương, vang sâu, nghe được chừng 2 giây. */
export function playSelect(bus: EffectsBus, gain: number, at: number): Voice {
  const { ctx } = bus
  const { out, dispose } = voiceOutput(bus, gain, 0.8, 0.9)
  const oscillators: OscillatorNode[] = []
  const end = at + 2.6

  const tone = (
    freq: number,
    start: number,
    level: number,
    attack: number,
    decay: number,
    to: AudioNode,
  ) => {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.frequency.value = freq
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(level, start + attack)
    env.gain.setTargetAtTime(0, start + attack, decay)
    osc.connect(env).connect(to)
    osc.start(start)
    osc.stop(end)
    oscillators.push(osc)
  }

  for (const [freq, delay, level, pan] of SELECT_NOTES) {
    const place = ctx.createStereoPanner()
    place.pan.value = pan
    place.connect(out)
    const t = at + delay
    // Hai dao động lệch nhau chút xíu: tiếng ngân gợn nhẹ thay vì đứng yên.
    tone(freq * 0.9985, t, level * 0.5, 0.045, 0.42, place)
    tone(freq * 1.0015, t, level * 0.5, 0.045, 0.42, place)
    tone(freq * 2, t, level * 0.16, 0.03, 0.22, place)
    tone(freq * 3.01, t, level * 0.04, 0.02, 0.12, place)
  }
  // Chiều sâu: âm trầm dâng lên chậm bên dưới.
  tone(EB2, at, 0.75, 0.28, 0.45, out)
  tone(EB3, at, 0.35, 0.2, 0.4, out)

  oscillators[0].onended = dispose
  return {
    release: (t) => out.gain.setTargetAtTime(0, t, 0.09),
  }
}

/** Hai nhịp của màn trập: [trễ (giây), tần số lọc, độ lớn]. */
const SHUTTER_CLICKS = [
  [0, 2600, 1],
  [0.075, 1700, 0.75],
] as const

/** "Chụp ảnh": hai tiếng tách nhỏ, khô, gần như không vang. */
export function playShutter(bus: EffectsBus, gain: number, at: number) {
  const { ctx } = bus
  const { out, dispose } = voiceOutput(bus, gain, 1, 0.12)
  let last: AudioBufferSourceNode | null = null
  for (const [delay, freq, level] of SHUTTER_CLICKS) {
    const start = at + delay
    const click = ctx.createBufferSource()
    click.buffer = bus.noise
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = freq
    band.Q.value = 0.9
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(level * 6, start + 0.002)
    env.gain.setTargetAtTime(0, start + 0.002, 0.014)
    click.connect(band).connect(env).connect(out)
    click.start(start, delay * 10, 0.12)
    last = click
  }
  if (last) last.onended = dispose
}

/** Hợp âm nền khi bay: [tần số, độ lớn, trái/phải]. */
const FLIGHT_CHORD = [
  [EB2, 0.5, 0],
  [BB2, 0.4, -0.4],
  [EB3, 0.34, 0.4],
  [BB3, 0.18, -0.6],
  [G4, 0.07, 0.6],
  [BB4, 0.05, -0.2],
] as const

/** Hết giờ này thì tự tắt dù không ai gọi release (giây). */
const FLIGHT_MAX_SECONDS = 40

/** "Bay tới": luồng gió sao và hợp âm mờ, kéo dài cho tới khi `release`. */
export function startFlight(bus: EffectsBus, gain: number, at: number): Voice {
  const { ctx } = bus
  const { out, dispose } = voiceOutput(bus, 0, 0.7, 0.8)
  const sources: AudioScheduledSourceNode[] = []
  const run = (node: AudioScheduledSourceNode) => {
    node.start(at)
    node.stop(at + FLIGHT_MAX_SECONDS + 6)
    sources.push(node)
    return node
  }
  const lfo = (hz: number, depth: number, param: AudioParam) => {
    const osc = ctx.createOscillator()
    const amount = ctx.createGain()
    osc.frequency.value = hz
    amount.gain.value = depth
    osc.connect(amount).connect(param)
    run(osc)
  }

  out.gain.setValueAtTime(0, at)
  out.gain.setTargetAtTime(gain, at, 0.55)

  // Gió sao: nhiễu qua bộ lọc mở dần ra khi tăng tốc, trôi chậm sang hai bên.
  const wind = ctx.createBufferSource()
  wind.buffer = bus.noise
  wind.loop = true
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 0.8
  band.frequency.setValueAtTime(220, at)
  band.frequency.setTargetAtTime(640, at, 1.1)
  const drift = ctx.createStereoPanner()
  wind.connect(band).connect(drift).connect(out)
  run(wind)
  lfo(0.17, 170, band.frequency)
  lfo(0.11, 0.55, drift.pan)

  // Hợp âm: mỗi nốt thở theo nhịp riêng nên nền luôn chuyển động.
  FLIGHT_CHORD.forEach(([freq, level, pan], i) => {
    const env = ctx.createGain()
    const place = ctx.createStereoPanner()
    env.gain.value = level
    place.pan.value = pan
    env.connect(place).connect(out)
    for (const detune of [-5, 5]) {
      const osc = ctx.createOscillator()
      osc.frequency.value = freq
      osc.detune.value = detune
      osc.connect(env)
      run(osc)
    }
    lfo(0.13 + i * 0.045, level * 0.35, env.gain)
  })

  let released = false
  const release = (t: number) => {
    if (released) return
    released = true
    out.gain.cancelScheduledValues(t)
    out.gain.setTargetAtTime(0, t, 0.75)
    band.frequency.cancelScheduledValues(t)
    band.frequency.setTargetAtTime(200, t, 0.9)
    for (const s of sources) s.stop(t + 5)
  }
  out.gain.setTargetAtTime(0, at + FLIGHT_MAX_SECONDS, 0.75)
  sources[0].onended = dispose
  return { release }
}
