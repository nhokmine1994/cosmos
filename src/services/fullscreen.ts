/**
 * Bọc Fullscreen API (kể cả tiền tố webkit cho Safari). Không phụ thuộc React.
 *
 * Quy tắc (spec §3.4): chỉ vào Fullscreen khi người dùng chủ động thao tác. `requestFullscreen`
 * phải được gọi đồng bộ trong trình xử lý click; nếu trình duyệt báo không có thao tác người dùng
 * đang hiệu lực (`navigator.userActivation`), hàm từ chối luôn mà không gọi API, nên không có
 * đường nào tự bật lại Fullscreen sau khi người dùng đã thoát.
 */

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null
  webkitFullscreenEnabled?: boolean
  webkitExitFullscreen?: () => Promise<void> | void
}

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void
}

/** Kết quả yêu cầu vào Fullscreen. */
export type FullscreenResult = 'entered' | 'denied' | 'unsupported'

const doc = () => document as FullscreenDocument

/**
 * Thời gian chờ tối đa cho một yêu cầu. Có môi trường không bao giờ trả lời (Promise không
 * resolve cũng không reject, vd. webview nhúng): quá hạn mà chưa vào được thì coi là bị từ chối.
 */
const RESPONSE_TIMEOUT_MS = 1500

export function isFullscreenSupported(): boolean {
  const el = document.documentElement as FullscreenElement
  return (
    (!!el.requestFullscreen && document.fullscreenEnabled !== false) ||
    (!!el.webkitRequestFullscreen && doc().webkitFullscreenEnabled !== false)
  )
}

export function isFullscreen(): boolean {
  return !!(document.fullscreenElement ?? doc().webkitFullscreenElement)
}

/** Có thao tác người dùng còn hiệu lực không (trình duyệt không có API này → coi như có). */
function hasUserActivation(): boolean {
  const ua = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation
  return ua ? ua.isActive : true
}

/** Gọi TRỰC TIẾP trong trình xử lý click/phím của người dùng (trước mọi `await`). */
export function requestFullscreen(): Promise<FullscreenResult> {
  if (isFullscreen()) return Promise.resolve('entered')
  if (!isFullscreenSupported()) return Promise.resolve('unsupported')
  if (!hasUserActivation()) return Promise.resolve('denied')

  const el = document.documentElement as FullscreenElement
  let request: Promise<void> | void
  try {
    request = el.requestFullscreen
      ? el.requestFullscreen({ navigationUI: 'hide' })
      : el.webkitRequestFullscreen?.()
  } catch {
    return Promise.resolve('denied')
  }
  return settle(request)
}

/**
 * Kết quả cuối của một yêu cầu: lấy cái đến trước trong (Promise của API, sự kiện đổi
 * Fullscreen, hết hạn chờ), rồi đối chiếu với trạng thái thật.
 */
function settle(request: Promise<void> | void): Promise<FullscreenResult> {
  return new Promise((resolve) => {
    let finished = false
    const finish = (rejected = false) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      off()
      resolve(!rejected && isFullscreen() ? 'entered' : 'denied')
    }
    const off = onFullscreenChange(() => finish())
    const timer = setTimeout(() => finish(), RESPONSE_TIMEOUT_MS)
    if (request instanceof Promise) {
      request.then(
        () => finish(),
        () => finish(true),
      )
    }
  })
}

export async function exitFullscreen(): Promise<void> {
  if (!isFullscreen()) return
  try {
    if (document.exitFullscreen) await document.exitFullscreen()
    else await doc().webkitExitFullscreen?.()
  } catch {
    // Đã thoát (vd. người dùng nhấn ESC cùng lúc): không cần làm gì.
  }
}

/** Đăng ký nghe vào/thoát Fullscreen (cả ESC, F11 không tính vì không phải Fullscreen API). */
export function onFullscreenChange(listener: () => void): () => void {
  document.addEventListener('fullscreenchange', listener)
  document.addEventListener('webkitfullscreenchange', listener)
  return () => {
    document.removeEventListener('fullscreenchange', listener)
    document.removeEventListener('webkitfullscreenchange', listener)
  }
}
