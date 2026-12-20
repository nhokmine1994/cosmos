import { getCameraRig, type CameraView } from '@/engine/camera'
import { getSystemNavigator } from '@/engine/camera/systemScale'
import { hasSeenOnboarding, markOnboardingSeen, ONBOARDING_STEPS } from '@/features/onboarding'
import { useAppStore } from '@/stores/useAppStore'
import { useOnboardingStore } from '@/stores/useOnboardingStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CameraMode } from '@/types/app'

/** Bay về góc nhìn cũ sau khi xem lại (giây). */
const RETURN_SECONDS = 2.5

/** Nơi người dùng đang đứng trước khi bấm "Xem lại giới thiệu". */
interface ReturnPoint {
  view: CameraView
  mode: CameraMode
  selectedId: string | null
}

let returnPoint: ReturnPoint | null = null

function seconds(value: number): number {
  return useAppStore.getState().settings.reducedMotion ? 0 : value
}

/** Khoảng cách nhìn (AU). Cảnh hệ chưa sẵn sàng → để camera tự chọn khoảng cách Focus. */
function systemDistance(to: { bodyId: string; distanceAu?: number; zoomOut?: number }) {
  if (to.distanceAu !== undefined || to.zoomOut === undefined) return to.distanceAu
  const focus = getSystemNavigator()?.focusDistance(to.bodyId)
  return focus ? focus * to.zoomOut : undefined
}

/** Tới chặng `index`. Dùng API camera sẵn có: bấm liên tiếp thì chặng bấm sau cùng thắng. */
export function goToOnboardingStep(index: number) {
  const step = ONBOARDING_STEPS[index]
  if (!step || !useOnboardingStore.getState().active) return
  useOnboardingStore.getState().set({ step: index })
  const selection = useSelectionStore.getState()
  selection.closeContextMenu()
  selection.select(null)
  // Free / Top / Side khoá hoặc đổi nghĩa thao tác đang được hướng dẫn.
  useAppStore.getState().setCameraMode('orbit')
  const rig = getCameraRig()
  const to = step.destination
  if (to.kind === 'system') rig?.focusSystemBody(to.bodyId, systemDistance(to))
  else
    rig?.setView(
      { scale: 'galaxy', mode: 'orbit', position: to.position, target: to.target },
      seconds(to.seconds),
    )
}

function start() {
  useUiStore.getState().closePanel()
  useUiStore.getState().setFactsOpen(false)
  useOnboardingStore.getState().set({ active: true })
  goToOnboardingStep(0)
}

/** Lần đầu trên thiết bị này: bắt đầu giới thiệu. */
export function startOnboardingIfNew() {
  if (hasSeenOnboarding() || useOnboardingStore.getState().active) return
  returnPoint = null
  start()
}

/** Xem lại từ Cài đặt / Giới thiệu: nhớ chỗ đang đứng để trả về khi xong. */
export function replayOnboarding() {
  const rig = getCameraRig()
  returnPoint = rig
    ? {
        view: rig.getView(),
        mode: useAppStore.getState().cameraMode,
        selectedId: useSelectionStore.getState().selectedId,
      }
    : null
  start()
}

/** Xem hết hoặc bỏ qua. `stay`: người dùng đã tự chuyển sang việc khác, không kéo camera về. */
export function endOnboarding({ stay = false } = {}) {
  if (!useOnboardingStore.getState().active) return
  useOnboardingStore.getState().set({ active: false })
  markOnboardingSeen()
  const back = returnPoint
  returnPoint = null
  if (!back || stay) return
  getCameraRig()?.setView(back.view, seconds(RETURN_SECONDS))
  if (back.mode !== 'cinematic') useAppStore.getState().setCameraMode(back.mode)
  useSelectionStore.getState().select(back.selectedId)
}
