import { AppSandbox } from './AppSandbox'
import { CameraModeHud } from '@/components/controls/CameraModeHud'
import { AboutPanel } from '@/components/panels/AboutPanel'
import { CinematicOverlay } from '@/components/overlays/CinematicOverlay'
import { HiddenUiHint } from '@/components/overlays/HiddenUiHint'
import { IntroSkipButton } from '@/components/overlays/IntroSkipButton'
import { getCameraRig } from '@/engine/camera'
import { SplashScreen } from '@/components/overlays/SplashScreen'
import { ToastStack } from '@/components/overlays/ToastStack'
import { ObjectLabels } from '@/components/overlays/ObjectLabels'
import { startAudio } from '@/features/audio'
import { startSessionPersistence } from '@/features/persistence'
import { BODIES, createdSystemBodies, exoSystemBodies, systemLabels } from '@/features/solar-system'
import { CATALOG, registerLabelElement } from '@/features/objects'
import { createdStarLabels } from '@/features/creation'
import { nearbyLabels, SELECTABLE_GAIA_STARS } from '@/features/nearby-stars'
import { isStar } from '@/features/creation/model/factory'
import { Fragment, useEffect, useMemo } from 'react'
import { displayedCreations, useCreationStore } from '@/stores/useCreationStore'
import { FULLSCREEN_TOAST_KEY, useDisplayActions } from '@/hooks/useDisplayActions'
import { useFullscreenState } from '@/hooks/useFullscreenState'
import { usePresence } from '@/hooks/usePresence'
import { useUiShortcuts } from '@/hooks/useUiShortcuts'
import { useCoarsePointer, useLayoutAttribute } from '@/hooks/useLayout'
import { touchHelp } from '@/components/controls/touchHelp'
import { useUiStore } from '@/stores/useUiStore'
import { useObjectShortcuts } from '@/hooks/useObjectShortcuts'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { useCreationShortcuts } from '@/hooks/useCreationShortcuts'
import { useCinematicStore } from '@/stores/useCinematicStore'
import { AppContextMenu } from './AppContextMenu'
import { AppCreationStudio } from './AppCreationStudio'
import { AppEarthSurface } from './AppEarthSurface'
import { AppEffectsPanel } from './AppEffectsPanel'
import { AppFacts } from './AppFacts'
import { AppGuideVideo } from './AppGuideVideo'
import { AppInspector } from './AppInspector'
import { AppLayersPanel } from './AppLayersPanel'
import { AppLibraryPanel } from './AppLibraryPanel'
import { AppMusic } from './AppMusic'
import { AppPhoto } from './AppPhoto'
import { AppRestorePrompt } from './AppRestorePrompt'
import { AppSearch } from './AppSearch'
import { AppSettingsPanel } from './AppSettingsPanel'
import { AppSky } from './AppSky'
import { AppTimeline } from './AppTimeline'
import { useAppStore } from '@/stores/useAppStore'
import { useOnboardingStore } from '@/stores/useOnboardingStore'
import { hasSeenOnboarding } from '@/features/onboarding'
import { AppOnboarding } from './AppOnboarding'
import { replayOnboarding, startOnboardingIfNew } from './onboarding'
import { AppToolbar } from './AppToolbar'
import { AppExoplanetsPanel } from './AppExoplanetsPanel'
import { watchSky } from './sky'
import { useSkyStore } from '@/stores/useSkyStore'
import { exoStarLabels, STANDALONE_EXO_STARS } from '@/features/exoplanets'

/** Đã nhắc cử chỉ cảm ứng (localStorage). */
const TOUCH_HELP_KEY = 'cosmos-touch-help'

/** Thời gian hiệu ứng thoát của màn hình chào (khớp `.cosmos-fade`). */
const SPLASH_EXIT_MS = 450

/**
 * Lớp giao diện đè lên canvas. Chọn overlay theo giai đoạn màn hình; chỉ ghép, không chứa logic
 * mô phỏng.
 */
export function UiLayer() {
  const phase = useUiStore((s) => s.phase)
  const preferred = useUiStore((s) => s.displayPreference)
  const uiHidden = useUiStore((s) => s.uiHidden)
  const openPanel = useUiStore((s) => s.openPanel)
  const closePanel = useUiStore((s) => s.closePanel)
  const inSystem = useAppStore((s) => s.viewMode === 'solar-system')
  const cinematic = useCinematicStore((s) => s.active)
  const onboarding = useOnboardingStore((s) => s.active)
  const sky = useSkyStore((s) => s.active)
  const exploring = phase === 'explore' && !uiHidden
  const splash = usePresence(phase === 'splash', SPLASH_EXIT_MS)
  const { enterFullscreen, continueWindowed } = useDisplayActions()
  const fullscreen = useFullscreenState()
  const layout = useLayoutAttribute()
  // Đổi ngôn ngữ: gắn lại cây giao diện để mọi chuỗi t() đổi ngay (trạng thái nằm trong store).
  const language = useAppStore((s) => s.settings.language)
  const setLanguage = (lang: 'vi' | 'en') =>
    useAppStore.getState().updateSettings({ language: lang })
  const coarse = useCoarsePointer()
  const setUiHidden = useUiStore((s) => s.setUiHidden)
  const notify = useUiStore((s) => s.notify)
  // Điện thoại: bảng và Inspector cùng chỗ → khi mở bảng thì tạm ẩn Inspector / thanh thời gian.
  const factsOpen = useUiStore((s) => s.factsOpen)
  const guideVideoOpen = useUiStore((s) => s.guideVideoOpen)
  const setGuideVideoOpen = useUiStore((s) => s.setGuideVideoOpen)
  const sheetOpen = layout !== 'desktop' && (openPanel !== null || factsOpen)
  // Nút nhạc và nút chụp ảnh đi cùng nhau.
  const cornerPlacement =
    phase !== 'explore' || cinematic ? 'top-left' : openPanel === 'sandbox' ? 'sandbox' : 'corner'
  useUiShortcuts()
  useObjectShortcuts()
  useCreationShortcuts()
  const confirm = useUiStore((s) => s.confirm)
  const closeConfirm = useUiStore((s) => s.closeConfirm)
  const dismissToastKey = useUiStore((s) => s.dismissToastKey)
  const creationObjects = useCreationStore((s) => s.objects)
  const creationDraft = useCreationStore((s) => s.draft)
  // Nhãn DOM cho mọi thiên thể có thể hiện trong cảnh hệ (gốc + tự tạo, kể cả bản xem trước).
  const { systemLabelItems, starLabelItems } = useMemo(() => {
    const created = displayedCreations({ objects: creationObjects, draft: creationDraft })
    return {
      systemLabelItems: [...BODIES, ...exoSystemBodies(), ...createdSystemBodies(created)],
      starLabelItems: created.filter(isStar),
    }
  }, [creationObjects, creationDraft])

  // Lần đầu trên thiết bị này: camera bay vào xong thì giới thiệu.
  useEffect(() => {
    if (phase === 'explore') startOnboardingIfNew()
  }, [phase])

  // Cảm ứng: nhắc cử chỉ một lần khi không đang giới thiệu (điện thoại ẩn dòng gợi ý của HUD).
  useEffect(() => {
    if (phase !== 'explore' || !coarse || onboarding || !hasSeenOnboarding()) return
    try {
      if (localStorage.getItem(TOUCH_HELP_KEY)) return
      localStorage.setItem(TOUCH_HELP_KEY, '1')
    } catch {
      // Trình duyệt chặn localStorage: vẫn nhắc (mỗi lần mở).
    }
    notify(touchHelp(), 'touch-help')
  }, [phase, coarse, onboarding, notify])

  // Đọc phiên trước + autosave (IndexedDB) suốt vòng đời app.
  useEffect(() => startSessionPersistence(), [])

  // Âm thanh (nhạc nền, tiếng bay) suốt vòng đời app; im lặng tới thao tác đầu tiên.
  useEffect(() => startAudio(), [])

  useEffect(() => watchSky(), [])

  // Fullscreen vào được muộn (sau hạn chờ): bỏ thông báo "đang chạy ở chế độ cửa sổ".
  useEffect(() => {
    if (fullscreen) dismissToastKey(FULLSCREEN_TOAST_KEY)
  }, [fullscreen, dismissToastKey])

  return (
    <Fragment key={language}>
      {/* Luôn gắn: vòng lặp frame tự ẩn nhãn khi chưa vào hoặc đang ẩn giao diện. */}
      <ObjectLabels items={CATALOG} register={registerLabelElement} />
      <ObjectLabels items={systemLabelItems} register={systemLabels.register} />
      <ObjectLabels items={starLabelItems} register={createdStarLabels.register} />
      <ObjectLabels items={SELECTABLE_GAIA_STARS} register={nearbyLabels.register} />
      <ObjectLabels items={STANDALONE_EXO_STARS} register={exoStarLabels.register} />
      {exploring && onboarding && (
        <>
          <AppOnboarding />
          {/* Điện thoại: không đủ chỗ cho cả thẻ giới thiệu và Inspector. */}
          {layout === 'desktop' && <AppInspector />}
          <AppContextMenu />
        </>
      )}
      <AppSky showHud={exploring && sky && !onboarding} />
      {exploring && sky && !onboarding && <AppTimeline />}
      {exploring && !cinematic && !onboarding && !sky && (
        <>
          <AppToolbar />
          {openPanel === 'settings' && <AppSettingsPanel />}
          {openPanel === 'layers' && <AppLayersPanel />}
          {openPanel === 'effects' && <AppEffectsPanel />}
          {openPanel === 'search' && <AppSearch />}
          {openPanel === 'library' && <AppLibraryPanel />}
          {openPanel === 'create' && <AppCreationStudio />}
          {openPanel === 'about' && (
            <AboutPanel
              onClose={closePanel}
              onReplayTour={replayOnboarding}
              onPlayGuide={() => setGuideVideoOpen(true)}
            />
          )}
          {openPanel === 'sandbox' && <AppSandbox />}
          {openPanel === 'exoplanets' && <AppExoplanetsPanel />}
          <AppRestorePrompt />
          {/* Bảng kiến thức nằm cùng góc với Inspector. */}
          {!sheetOpen && !factsOpen && <AppInspector />}
          <AppContextMenu />
          {inSystem && !sheetOpen && <AppTimeline />}
          <CameraModeHud />
          {openPanel !== 'sandbox' && <AppFacts />}
        </>
      )}
      {exploring && cinematic && <CinematicOverlay />}
      {inSystem && phase !== 'splash' && (
        <AppEarthSurface
          showHud={exploring && !cinematic && !onboarding && !sheetOpen && !sky}
          showPin={exploring && !cinematic && !onboarding && !sky}
        />
      )}
      {phase === 'intro' && !uiHidden && (
        <IntroSkipButton onSkip={() => getCameraRig()?.skipFlight()} />
      )}
      {!uiHidden && <ToastStack />}
      {guideVideoOpen && <AppGuideVideo />}
      {confirm && (
        <ConfirmDialog
          {...confirm}
          onCancel={closeConfirm}
          onConfirm={() => {
            closeConfirm()
            confirm.onConfirm()
          }}
        />
      )}
      {uiHidden && phase !== 'splash' && (
        <HiddenUiHint touch={coarse} onShow={() => setUiHidden(false)} />
      )}
      {splash.mounted && (
        <SplashScreen
          state={splash.state}
          preferred={preferred}
          onEnterFullscreen={enterFullscreen}
          onContinueWindowed={continueWindowed}
          language={language}
          onLanguageChange={setLanguage}
        />
      )}
      {/* Sau màn hình chào trong DOM để nổi lên trên nó. */}
      {!uiHidden && <AppMusic placement={cornerPlacement} />}
      <AppPhoto placement={uiHidden ? null : cornerPlacement} />
    </Fragment>
  )
}
