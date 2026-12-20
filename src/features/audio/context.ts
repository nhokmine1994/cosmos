let ctx: AudioContext | null = null

/**
 * Tạo (hoặc đánh thức) AudioContext. Chỉ gọi trong một thao tác của người dùng: trình duyệt chặn âm
 * thanh trước đó. null = trình duyệt không hỗ trợ Web Audio.
 */
export function unlockAudio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  if (!ctx) {
    // Safari iOS: hoà cùng nhạc người dùng đang nghe ở app khác thay vì ngắt nó.
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'ambient'
    ctx = new AudioContext()
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
  return ctx
}

/** AudioContext đang chạy; null khi người dùng chưa thao tác hoặc trình duyệt đang tạm ngưng. */
export function runningAudio(): AudioContext | null {
  return ctx?.state === 'running' ? ctx : null
}
