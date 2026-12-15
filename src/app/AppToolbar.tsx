import { FloatingToolbar } from '@/components/toolbar/FloatingToolbar'
import {
  EnterFullscreenIcon,
  ExitFullscreenIcon,
  HideUiIcon,
  SettingsIcon,
} from '@/components/toolbar/icons'
import { ToolbarButton } from '@/components/toolbar/ToolbarButton'
import { useDisplayActions } from '@/hooks/useDisplayActions'
import { useFullscreenState } from '@/hooks/useFullscreenState'
import { useUiStore } from '@/stores/useUiStore'

/** Các nút của toolbar trong Galaxy Explorer (ghép hành động; component toolbar chỉ hiển thị). */
export function AppToolbar() {
  const hideUi = useUiStore((s) => s.setUiHidden)
  const openPanel = useUiStore((s) => s.openPanel)
  const togglePanel = useUiStore((s) => s.togglePanel)
  const fullscreen = useFullscreenState()
  const { toggleFullscreen } = useDisplayActions()

  return (
    <FloatingToolbar>
      <ToolbarButton
        icon={<SettingsIcon />}
        label="Cài đặt"
        pressed={openPanel === 'settings'}
        onClick={() => togglePanel('settings')}
      />
      <ToolbarButton
        icon={fullscreen ? <ExitFullscreenIcon /> : <EnterFullscreenIcon />}
        label={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
        onClick={toggleFullscreen}
      />
      <ToolbarButton
        icon={<HideUiIcon />}
        label="Ẩn giao diện"
        shortcut="H"
        onClick={() => hideUi(true)}
      />
    </FloatingToolbar>
  )
}
