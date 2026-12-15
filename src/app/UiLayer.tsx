import { CameraModeHud } from '@/components/hud/CameraModeHud'
import { SplashScreen } from '@/components/overlays/SplashScreen'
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
  const setPhase = useUiStore((s) => s.setPhase)
  const splash = usePresence(phase === 'splash', SPLASH_EXIT_MS)

  const enter = () => setPhase('explore')

  return (
    <>
      {phase === 'explore' && <CameraModeHud />}
      {splash.mounted && (
        <SplashScreen state={splash.state} onEnterFullscreen={enter} onContinueWindowed={enter} />
      )}
    </>
  )
}
