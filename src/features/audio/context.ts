let ctx: AudioContext | null = null
let videoOpen = false

/**
 * Safari iOS: bình thường hoà cùng nhạc người dùng đang nghe ở app khác thay vì ngắt nó. Kiểu
 * 'ambient' bị công tắc im lặng tắt tiếng, nên khi xem video phải đổi sang 'playback'.
 */
function applySession() {
  const session = (navigator as { audioSession?: { type: string } }).audioSession
  if (session) session.type = videoOpen ? 'playback' : 'ambient'
}

export function setVideoAudio(open: boolean) {
  videoOpen = open
  applySession()
}

/**
 * Tạo (hoặc đánh thức) AudioContext. Chỉ gọi trong một thao tác của người dùng: trình duyệt chặn âm
 * thanh trước đó. null = trình duyệt không hỗ trợ Web Audio.
 */
export function unlockAudio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  if (!ctx) {
    applySession()
    ctx = new AudioContext()
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
  return ctx
}

/** AudioContext đang chạy; null khi người dùng chưa thao tác hoặc trình duyệt đang tạm ngưng. */
export function runningAudio(): AudioContext | null {
  return ctx?.state === 'running' ? ctx : null
}
