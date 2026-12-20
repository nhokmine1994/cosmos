import { FloatingToolbar } from '@/components/toolbar/FloatingToolbar'
import {
  CinematicIcon,
  CreateIcon,
  EffectsIcon,
  EnterFullscreenIcon,
  ExploreIcon,
  ExitFullscreenIcon,
  ExoplanetsIcon,
  GuideVideoIcon,
  HideUiIcon,
  InfoIcon,
  LayersIcon,
  LocateIcon,
  SavedIcon,
  SearchIcon,
  SandboxIcon,
  SettingsIcon,
  SkyIcon,
} from '@/components/toolbar/icons'
import { ToolbarButton } from '@/components/toolbar/ToolbarButton'
import { getCameraRig, OVERVIEW_POSE } from '@/engine/camera'
import { requestMyLocation } from '@/features/my-location/locate'
import { useDisplayActions } from '@/hooks/useDisplayActions'
import { useFullscreenState } from '@/hooks/useFullscreenState'
import { useCinematicStore } from '@/stores/useCinematicStore'
import { useUiStore } from '@/stores/useUiStore'
import { t } from '@/i18n'
import { useKeyLabel } from '@/hooks/useKeyLabel'
import { openSky } from './sky'

/** Thời gian bay về toàn cảnh (giây). */
const OVERVIEW_FLIGHT_SECONDS = 2.2

/** Các nút của toolbar trong Galaxy Explorer (ghép hành động; component toolbar chỉ hiển thị). */
export function AppToolbar() {
  const hideUi = useUiStore((s) => s.setUiHidden)
  const openPanel = useUiStore((s) => s.openPanel)
  const togglePanel = useUiStore((s) => s.togglePanel)
  const guideVideoOpen = useUiStore((s) => s.guideVideoOpen)
  const setGuideVideoOpen = useUiStore((s) => s.setGuideVideoOpen)
  const cinematic = useCinematicStore((s) => s.active)
  const toggleCinematic = useCinematicStore((s) => s.toggle)
  const fullscreen = useFullscreenState()
  const { toggleFullscreen } = useDisplayActions()
  const k = useKeyLabel()

  return (
    <FloatingToolbar>
      <ToolbarButton
        icon={<ExploreIcon />}
        label={t('Về toàn cảnh thiên hà', 'Back to galaxy overview')}
        onClick={() => getCameraRig()?.flyTo(OVERVIEW_POSE, OVERVIEW_FLIGHT_SECONDS)}
      />
      <ToolbarButton
        icon={<CinematicIcon />}
        label={t('Cinematic Mode (hành trình tự động)', 'Cinematic Mode (automatic tour)')}
        shortcut={k('cinematic')}
        pressed={cinematic}
        onClick={toggleCinematic}
      />
      <ToolbarButton
        icon={<SearchIcon />}
        label={t('Tìm kiếm', 'Search')}
        shortcut={k('search')}
        pressed={openPanel === 'search'}
        onClick={() => togglePanel('search')}
      />
      <ToolbarButton
        icon={<LocateIcon />}
        label={t('Vị trí của tôi (trên Trái Đất)', 'My location (on Earth)')}
        onClick={requestMyLocation}
      />
      <ToolbarButton
        icon={<SkyIcon />}
        label={t('Ngắm trời từ mặt đất', 'Look at the sky from the ground')}
        onClick={openSky}
      />
      <ToolbarButton
        icon={<ExoplanetsIcon />}
        label={t('Hệ hành tinh xa', 'Exoplanet systems')}
        pressed={openPanel === 'exoplanets'}
        onClick={() => togglePanel('exoplanets')}
      />
      <ToolbarButton
        icon={<LayersIcon />}
        label={t('Lớp hiển thị', 'Layers')}
        pressed={openPanel === 'layers'}
        onClick={() => togglePanel('layers')}
      />
      <ToolbarButton
        icon={<EffectsIcon />}
        label={t('Hiệu ứng hình ảnh', 'Visual effects')}
        pressed={openPanel === 'effects'}
        onClick={() => togglePanel('effects')}
      />
      <ToolbarButton
        icon={<SavedIcon />}
        label={t(
          'Đã lưu (góc nhìn, yêu thích, xuất/nhập)',
          'Saved (views, favorites, export/import)',
        )}
        shortcut={k('library')}
        pressed={openPanel === 'library'}
        onClick={() => togglePanel('library')}
      />
      <ToolbarButton
        icon={<CreateIcon />}
        label={t(
          'Creation Studio (tạo hành tinh, ngôi sao, hệ sao)',
          'Creation Studio (create planets, stars, systems)',
        )}
        shortcut={k('create')}
        pressed={openPanel === 'create'}
        onClick={() => togglePanel('create')}
      />
      <ToolbarButton
        icon={<SandboxIcon />}
        label={t('Hộp cát trọng lực (n-body)', 'Gravity sandbox (n-body)')}
        shortcut={k('sandbox')}
        pressed={openPanel === 'sandbox'}
        onClick={() => togglePanel('sandbox')}
      />
      <ToolbarButton
        icon={<SettingsIcon />}
        label={t('Cài đặt', 'Settings')}
        pressed={openPanel === 'settings'}
        onClick={() => togglePanel('settings')}
      />
      <ToolbarButton
        icon={<GuideVideoIcon />}
        label={t('Video hướng dẫn', 'Guide video')}
        pressed={guideVideoOpen}
        onClick={() => setGuideVideoOpen(true)}
      />
      <ToolbarButton
        icon={<InfoIcon />}
        label={t('Giới thiệu & nguồn ảnh', 'About & image credits')}
        pressed={openPanel === 'about'}
        onClick={() => togglePanel('about')}
      />
      <ToolbarButton
        icon={fullscreen ? <ExitFullscreenIcon /> : <EnterFullscreenIcon />}
        label={
          fullscreen
            ? t('Thoát toàn màn hình', 'Exit fullscreen')
            : t('Toàn màn hình', 'Fullscreen')
        }
        onClick={toggleFullscreen}
      />
      <ToolbarButton
        icon={<HideUiIcon />}
        label={t('Ẩn giao diện', 'Hide interface')}
        shortcut={k('hideUi')}
        onClick={() => hideUi(true)}
      />
    </FloatingToolbar>
  )
}
