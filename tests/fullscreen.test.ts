// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  exitFullscreen,
  isFullscreen,
  onFullscreenChange,
  requestFullscreen,
} from '@/services/fullscreen'

/** Trình duyệt giả: Fullscreen API đổi trạng thái thật và bắn sự kiện; điều khiển được userActivation. */
function fakeBrowser() {
  let element: Element | null = null
  const activation = { isActive: false }
  const request = vi.fn(() => {
    element = document.documentElement
    document.dispatchEvent(new Event('fullscreenchange'))
    return Promise.resolve()
  })
  Object.defineProperty(document, 'fullscreenElement', { get: () => element, configurable: true })
  Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true })
  Object.defineProperty(navigator, 'userActivation', { value: activation, configurable: true })
  Element.prototype.requestFullscreen = request as unknown as Element['requestFullscreen']
  document.exitFullscreen = () => {
    element = null
    document.dispatchEvent(new Event('fullscreenchange'))
    return Promise.resolve()
  }
  /** Người dùng nhấn ESC: trình duyệt tự thoát, không qua code của app. */
  const pressEsc = () => {
    element = null
    document.dispatchEvent(new Event('fullscreenchange'))
  }
  return { request, activation, pressEsc }
}

describe('services/fullscreen', () => {
  let browser: ReturnType<typeof fakeBrowser>
  beforeEach(() => {
    browser = fakeBrowser()
  })
  afterEach(() => vi.restoreAllMocks())

  it('vào Fullscreen khi có thao tác người dùng', async () => {
    browser.activation.isActive = true
    await expect(requestFullscreen()).resolves.toBe('entered')
    expect(isFullscreen()).toBe(true)
    expect(browser.request).toHaveBeenCalledTimes(1)
  })

  it('không gọi API khi không có thao tác người dùng (không tự bật)', async () => {
    browser.activation.isActive = false
    await expect(requestFullscreen()).resolves.toBe('denied')
    expect(browser.request).not.toHaveBeenCalled()
  })

  it('sau khi người dùng nhấn ESC thoát, không có gì tự gọi lại Fullscreen', async () => {
    browser.activation.isActive = true
    await requestFullscreen()
    browser.activation.isActive = false
    const changes = vi.fn()
    const off = onFullscreenChange(changes)
    browser.pressEsc()
    // Một lần gọi "tự động" (không có thao tác) sau đó phải bị chặn.
    await expect(requestFullscreen()).resolves.toBe('denied')
    off()
    expect(changes).toHaveBeenCalledTimes(1)
    expect(isFullscreen()).toBe(false)
    expect(browser.request).toHaveBeenCalledTimes(1)
  })

  it('báo unsupported khi trình duyệt không có Fullscreen API', async () => {
    browser.activation.isActive = true
    // @ts-expect-error mô phỏng trình duyệt thiếu API
    Element.prototype.requestFullscreen = undefined
    await expect(requestFullscreen()).resolves.toBe('unsupported')
  })

  it('Promise không bao giờ trả lời → coi là bị từ chối sau hạn chờ', async () => {
    vi.useFakeTimers()
    browser.activation.isActive = true
    Element.prototype.requestFullscreen = () => new Promise<void>(() => {})
    const result = requestFullscreen()
    await vi.advanceTimersByTimeAsync(2000)
    await expect(result).resolves.toBe('denied')
    vi.useRealTimers()
  })

  it('exitFullscreen khi đang không Fullscreen thì không làm gì', async () => {
    await expect(exitFullscreen()).resolves.toBeUndefined()
  })
})
