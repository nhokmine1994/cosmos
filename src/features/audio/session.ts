import { onFlightFrame } from '@/engine/camera'
import { useMusicStore } from '@/stores/useMusicStore'
import { setVideoAudio, unlockAudio } from './context'
import { FlightSound } from './effects'
import { MusicPlayer } from './music'

/** Nút nhạc tự xử lý cú bấm của nó: bấm để TẮT ngay từ đầu thì không được bật nhạc lên trước. */
export const MUSIC_TOGGLE_ATTR = 'data-music-toggle'

/** Thao tác mà mọi trình duyệt (kể cả Safari iOS) coi là cho phép phát âm thanh. */
const GESTURES = ['click', 'touchend', 'keydown'] as const

const music = new MusicPlayer(import.meta.env.BASE_URL)

/** Bật/tắt nhạc nền (gọi từ nút bấm): bật thì luôn phát từ đầu. */
export function toggleMusic() {
  const { enabled, setEnabled } = useMusicStore.getState()
  const ctx = unlockAudio()
  setEnabled(!enabled)
  if (enabled) music.stop()
  else if (ctx) music.start(ctx)
}

/** Nhường tiếng cho video: nhạc nền tạm dừng tới khi gọi hàm trả về, rồi phát tiếp chỗ cũ. */
export function holdMusic(): () => void {
  music.setHeld(true)
  setVideoAudio(true)
  return () => {
    setVideoAudio(false)
    music.setHeld(false)
  }
}

/**
 * Chạy âm thanh suốt vòng đời app. Trình duyệt chỉ cho phát sau khi người dùng bấm vào trang: thao
 * tác đầu tiên mở khoá âm thanh và (nếu đang bật) bắt đầu tải, phát nhạc nền.
 */
export function startAudio(): () => void {
  const flight = new FlightSound()
  const onGesture = (e: Event) => {
    const ctx = unlockAudio()
    const onToggle = e.target instanceof Element && e.target.closest(`[${MUSIC_TOGGLE_ATTR}]`)
    if (ctx && !onToggle && useMusicStore.getState().enabled && !music.active) music.start(ctx)
  }
  const onVisibility = () => music.setHidden(document.hidden)
  const stopFlight = onFlightFrame((flying) => (flying ? flight.beat() : flight.end()))

  for (const type of GESTURES) window.addEventListener(type, onGesture, true)
  document.addEventListener('visibilitychange', onVisibility)
  return () => {
    for (const type of GESTURES) window.removeEventListener(type, onGesture, true)
    document.removeEventListener('visibilitychange', onVisibility)
    stopFlight()
    flight.end()
    music.stop()
  }
}
