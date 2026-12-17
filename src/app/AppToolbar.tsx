import { FloatingToolbar } from '@/components/toolbar/FloatingToolbar'
import {
  CinematicIcon,
  CreateIcon,
  EffectsIcon,
  EnterFullscreenIcon,
  ExploreIcon,
  ExitFullscreenIcon,
  HideUiIcon,
  InfoIcon,
  LayersIcon,
  SavedIcon,
  SearchIcon,
  SettingsIcon,
} from '@/components/toolbar/icons'
import { ToolbarButton } from '@/components/toolbar/ToolbarButton'
import { getCameraRig, OVERVIEW_POSE } from '@/engine/camera'
import { useDisplayActions } from '@/hooks/useDisplayActions'
import { useFullscreenState } from '@/hooks/useFullscreenState'
import { useCinematicStore } from '@/stores/useCinematicStore'
import { useUiStore } from '@/stores/useUiStore'

/** Thời gian bay về toàn cảnh (giây). */
const OVERVIEW_FLIGHT_SECONDS = 2.2

/** Các nút của toolbar trong Galaxy Explorer (ghép hành động; component toolbar chỉ hiển thị). */
export function AppToolbar() {
  const hideUi = useUiStore((s) => s.setUiHidden)
  const openPanel = useUiStore((s) => s.openPanel)
  const togglePanel = useUiStore((s) => s.togglePanel)
  const cinematic = useCinematicStore((s) => s.active)
  const toggleCinematic = useCinematicStore((s) => s.toggle)
  const fullscreen = useFullscreenState()
  const { toggleFullscreen } = useDisplayActions()

  return (
    <FloatingToolbar>
      <ToolbarButton
        icon={<ExploreIcon />}
        label="Về toàn cảnh thiên hà"
        onClick={() => getCameraRig()?.flyTo(OVERVIEW_POSE, OVERVIEW_FLIGHT_SECONDS)}
      />
      <ToolbarButton
        icon={<CinematicIcon />}
        label="Cinematic Mode (hành trình tự động)"
        shortcut="V"
        pressed={cinematic}
        onClick={toggleCinematic}
      />
      <ToolbarButton
        icon={<SearchIcon />}
        label="Tìm kiếm"
        shortcut="/"
        pressed={openPanel === 'search'}
        onClick={() => togglePanel('search')}
      />
      <ToolbarButton
        icon={<LayersIcon />}
        label="Lớp hiển thị"
        pressed={openPanel === 'layers'}
        onClick={() => togglePanel('layers')}
      />
      <ToolbarButton
        icon={<EffectsIcon />}
        label="Hiệu ứng hình ảnh"
        pressed={openPanel === 'effects'}
        onClick={() => togglePanel('effects')}
      />
      <ToolbarButton
        icon={<SavedIcon />}
        label="Đã lưu (góc nhìn, yêu thích, xuất/nhập)"
        shortcut="B"
        pressed={openPanel === 'library'}
        onClick={() => togglePanel('library')}
      />
      <ToolbarButton
        icon={<CreateIcon />}
        label="Creation Studio (tạo hành tinh, ngôi sao, hệ sao)"
        shortcut="N"
        pressed={openPanel === 'create'}
        onClick={() => togglePanel('create')}
      />
      <ToolbarButton
        icon={<SettingsIcon />}
        label="Cài đặt"
        pressed={openPanel === 'settings'}
        onClick={() => togglePanel('settings')}
      />
      <ToolbarButton
        icon={<InfoIcon />}
        label="Giới thiệu & nguồn ảnh"
        pressed={openPanel === 'about'}
        onClick={() => togglePanel('about')}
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
