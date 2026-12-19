import { create } from 'zustand'
import { idbDelete, idbGet, idbSet } from '@/services/idb'
import { useOnboardingStore } from '@/stores/useOnboardingStore'
import { useUiStore } from '@/stores/useUiStore'
import { applySession, captureSession } from './session'
import { readStoredSession, type SessionSnapshot } from './snapshot'

const SESSION_KEY = 'cosmos-session'
/** Chu kỳ autosave (ms): chỉ ghi khi có thay đổi. */
export const AUTOSAVE_INTERVAL_MS = 3_000

/**
 * - loading: đang đọc phiên trước;
 * - ask: có phiên trước, chờ người dùng chọn khôi phục hay không (chưa ghi đè);
 * - ready: autosave đang chạy.
 */
type Status = 'loading' | 'ask' | 'ready'

interface SessionState {
  status: Status
  previous: SessionSnapshot | null
  restore: () => void
  dismiss: () => void
}

export const useSessionStore = create<SessionState>()((set, get) => ({
  status: 'loading',
  previous: null,
  restore: () => {
    const prev = get().previous
    set({ status: 'ready', previous: null })
    if (prev) applySession(prev)
  },
  dismiss: () => set({ status: 'ready', previous: null }),
}))

let lastSaved = ''

async function save(force = false) {
  if (useSessionStore.getState().status !== 'ready') return
  if (useUiStore.getState().phase !== 'explore') return
  // Góc nhìn của phần giới thiệu không phải phiên của người dùng.
  if (useOnboardingStore.getState().active) return
  const s = captureSession()
  if (!s) return
  // So sánh bỏ qua savedAt: không ghi lại khi không có gì đổi.
  const key = JSON.stringify({ ...s, savedAt: 0 })
  if (!force && key === lastSaved) return
  lastSaved = key
  await idbSet(SESSION_KEY, s)
}

/** Xoá phiên đã lưu (vd. người dùng xoá dữ liệu). */
export async function clearStoredSession() {
  lastSaved = ''
  await idbDelete(SESSION_KEY)
}

/** Đọc phiên trước, rồi autosave định kỳ + khi tab ẩn / đóng. Trả về hàm dừng. */
export function startSessionPersistence(): () => void {
  let stopped = false
  void idbGet<unknown>(SESSION_KEY).then((raw) => {
    if (stopped) return
    const previous = readStoredSession(raw)
    useSessionStore.setState({ status: previous ? 'ask' : 'ready', previous })
  })
  const timer = setInterval(() => void save(), AUTOSAVE_INTERVAL_MS)
  const onHide = () => {
    if (document.visibilityState === 'hidden') void save(true)
  }
  const onPageHide = () => void save(true)
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('pagehide', onPageHide)
  return () => {
    stopped = true
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onHide)
    window.removeEventListener('pagehide', onPageHide)
  }
}
