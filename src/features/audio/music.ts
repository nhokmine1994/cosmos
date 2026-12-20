import { MUSIC_FADE_IN, MUSIC_FADE_OUT, MUSIC_FILES, MUSIC_GAIN } from './config'

/**
 * Nhạc nền: một thẻ <audio> phát dần (không giải nén cả bài vào bộ nhớ), đi qua GainNode vì Safari
 * iOS bỏ qua `audio.volume`. File chỉ được tải ở lần phát đầu tiên.
 */
export class MusicPlayer {
  private el: HTMLAudioElement | null = null
  private gain: GainNode | null = null
  private ctx: AudioContext | null = null
  private stopTimer: ReturnType<typeof setTimeout> | undefined
  /** Đang muốn phát (kể cả khi tạm dừng vì tab ẩn). */
  private wanted = false
  private hidden = false
  /** Đang nhường tiếng cho video hướng dẫn. */
  private held = false
  private readonly base: string

  constructor(base: string) {
    this.base = base
  }

  get active(): boolean {
    return this.wanted
  }

  /** Phát từ đầu bài. Gọi trong một thao tác của người dùng. */
  start(ctx: AudioContext) {
    clearTimeout(this.stopTimer)
    this.wanted = true
    const el = this.element(ctx)
    // Lần trước tải hỏng (mất mạng): tải lại.
    if (el.error) el.load()
    el.currentTime = 0
    this.fade(0, 0)
    this.play()
  }

  stop() {
    this.wanted = false
    this.fade(0, MUSIC_FADE_OUT)
    clearTimeout(this.stopTimer)
    this.stopTimer = setTimeout(() => this.el?.pause(), MUSIC_FADE_OUT * 1000 + 50)
  }

  /** Tab ẩn / điện thoại khoá: tạm dừng; quay lại thì phát tiếp chỗ cũ. */
  setHidden(hidden: boolean) {
    this.hidden = hidden
    this.sync()
  }

  setHeld(held: boolean) {
    this.held = held
    this.sync()
  }

  private sync() {
    if (!this.wanted) return
    if (this.hidden || this.held) this.el?.pause()
    else this.play()
  }

  private play() {
    if (this.hidden || this.held) return
    this.el?.play().then(
      () => this.wanted && this.fade(MUSIC_GAIN, MUSIC_FADE_IN),
      (error: DOMException) => {
        // AbortError: vừa bấm tắt. Còn lại (bị chặn, mất mạng): thao tác sau sẽ thử lại.
        if (error.name !== 'AbortError') this.wanted = false
      },
    )
  }

  private element(ctx: AudioContext): HTMLAudioElement {
    if (this.el) return this.el
    const el = new Audio()
    el.loop = true
    const opus = el.canPlayType('audio/ogg; codecs="opus"') !== ''
    el.src = this.base + (opus ? MUSIC_FILES.opus : MUSIC_FILES.mp3)
    const gain = ctx.createGain()
    gain.gain.value = 0
    ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination)
    this.ctx = ctx
    this.gain = gain
    this.el = el
    return el
  }

  private fade(to: number, seconds: number) {
    if (!this.ctx || !this.gain) return
    const now = this.ctx.currentTime
    const g = this.gain.gain
    const from = g.value
    g.cancelScheduledValues(now)
    g.setValueAtTime(seconds === 0 ? to : from, now)
    if (seconds > 0) g.linearRampToValueAtTime(to, now + seconds)
  }
}
