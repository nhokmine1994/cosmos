import { CameraModeHud } from '@/components/hud/CameraModeHud'
import { SplashScreen } from '@/components/overlays/SplashScreen'
import { ToastStack } from '@/components/overlays/ToastStack'
import { useDisplayActions } from '@/hooks/useDisplayActions'
import { usePresence } from '@/hooks/usePresence'
import { useUiStore } from '@/stores/useUiStore'

/** Thời gian hiệu ứng thoát của màn hình chào (khớp `.cosmos-fade`). */
const SPLASH_EXIT_MS = 450

/**
 * Lớp giao diện đè lên canvas. Chọn overlay theo giai đoạn màn hình; chỉ ghép, không chứa logic
 * mô phỏng.
 */
export function UiLayer() {
  const phase = useUiStore((s) => s.phase)
  const preferred = useUiStore((s) => s.displayPreference)
  const splash = usePresence(phase === 'splash', SPLASH_EXIT_MS)
  const { enterFullscreen, continueWindowed } = useDisplayActions()

  return (
    <>
      {phase === 'explore' && <CameraModeHud />}
      <ToastStack />
      {splash.mounted && (
        <SplashScreen
          state={splash.state}
          preferred={preferred}
          onEnterFullscreen={enterFullscreen}
          onContinueWindowed={continueWindowed}
        />
      )}
    </>
  )
}
