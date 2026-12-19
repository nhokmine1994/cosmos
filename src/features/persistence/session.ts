import { getCameraRig, type CameraView } from '@/engine/camera'
import { simClock } from '@/engine/time'
import { storableView } from '@/features/my-location/privacyView'
import { useAppStore } from '@/stores/useAppStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useSimStore } from '@/stores/useSimStore'
import type { SessionSnapshot } from './snapshot'

/** Chụp phiên hiện tại; null khi camera chưa sẵn sàng. */
export function captureSession(): SessionSnapshot | null {
  const storable = storableView()
  if (!storable) return null
  return {
    savedAt: Date.now(),
    camera: storable.view,
    simTimeMs: simClock.ms,
    timeScale: useAppStore.getState().settings.timeScale,
    playing: useSimStore.getState().playing,
    selectedId: useSelectionStore.getState().selectedId,
  }
}

/** Thời gian bay khi khôi phục (0 nếu người dùng chọn giảm chuyển động). */
export function restoreFlightSeconds(): number {
  return useAppStore.getState().settings.reducedMotion ? 0 : 2.5
}

/** Áp dụng phiên: thời gian trước (vị trí hành tinh), rồi camera, rồi đối tượng đang chọn. */
export function applySession(s: SessionSnapshot, seconds = restoreFlightSeconds()) {
  useSimStore.getState().jumpTo(s.simTimeMs)
  useSimStore.getState().setPlaying(s.playing)
  useAppStore.getState().updateSettings({ timeScale: s.timeScale })
  useSelectionStore.getState().select(s.selectedId)
  getCameraRig()?.setView(s.camera, seconds)
}

/** Tới một góc nhìn đã lưu; góc nhìn trong hệ thì đưa thời gian về lúc lưu (đúng bố cục). */
export function goToView(view: CameraView, simTimeMs: number) {
  if (view.scale === 'system') useSimStore.getState().jumpTo(simTimeMs)
  getCameraRig()?.setView(view, restoreFlightSeconds())
}
