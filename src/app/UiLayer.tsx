import { CameraModeHud } from '@/components/controls/CameraModeHud'
import { AboutPanel } from '@/components/panels/AboutPanel'
import { CinematicOverlay } from '@/components/overlays/CinematicOverlay'
import { HiddenUiHint } from '@/components/overlays/HiddenUiHint'
import { IntroSkipButton } from '@/components/overlays/IntroSkipButton'
import { getCameraRig } from '@/engine/camera'
import { SplashScreen } from '@/components/overlays/SplashScreen'
import { ToastStack } from '@/components/overlays/ToastStack'
import { ObjectLabels } from '@/components/overlays/ObjectLabels'
import { startSessionPersistence } from '@/features/persistence'
import { BODIES, createdSystemBodies, systemLabels } from '@/features/solar-system'
import { CATALOG, registerLabelElement } from '@/features/objects'
import { createdStarLabels } from '@/features/creation'
import { isStar } from '@/features/creation/model/factory'
import { useEffect, useMemo } from 'react'
import { displayedCreations, useCreationStore } from '@/stores/useCreationStore'
import { FULLSCREEN_TOAST_KEY, useDisplayActions } from '@/hooks/useDisplayActions'
import { useFullscreenState } from '@/hooks/useFullscreenState'
import { usePresence } from '@/hooks/usePresence'
import { useUiShortcuts } from '@/hooks/useUiShortcuts'
import { useUiStore } from '@/stores/useUiStore'
import { useObjectShortcuts } from '@/hooks/useObjectShortcuts'
import { ConfirmDialog } from '@/components/overlays/ConfirmDialog'
import { useCreationShortcuts } from '@/hooks/useCreationShortcuts'
import { useCinematicStore } from '@/stores/useCinematicStore'
import { AppContextMenu } from './AppContextMenu'
import { AppCreationStudio } from './AppCreationStudio'
import { AppEffectsPanel } from './AppEffectsPanel'
import { AppInspector } from './AppInspector'
import { AppLayersPanel } from './AppLayersPanel'
import { AppLibraryPanel } from './AppLibraryPanel'
import { AppRestorePrompt } from './AppRestorePrompt'
import { AppSearch } from './AppSearch'
import { AppSettingsPanel } from './AppSettingsPanel'
import { AppTimeline } from './AppTimeline'
import { useAppStore } from '@/stores/useAppStore'
import { AppToolbar } from './AppToolbar'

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
  const exploring = phase === 'explore' && !uiHidden
  const splash = usePresence(phase === 'splash', SPLASH_EXIT_MS)
  const { enterFullscreen, continueWindowed } = useDisplayActions()
  const fullscreen = useFullscreenState()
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
      systemLabelItems: [...BODIES, ...createdSystemBodies(created)],
      starLabelItems: created.filter(isStar),
    }
  }, [creationObjects, creationDraft])

  // Đọc phiên trước + autosave (IndexedDB) suốt vòng đời app.
  useEffect(() => startSessionPersistence(), [])

  // Fullscreen vào được muộn (sau hạn chờ): bỏ thông báo "đang chạy ở chế độ cửa sổ".
  useEffect(() => {
    if (fullscreen) dismissToastKey(FULLSCREEN_TOAST_KEY)
  }, [fullscreen, dismissToastKey])

  return (
    <>
      {/* Luôn gắn: vòng lặp frame tự ẩn nhãn khi chưa vào hoặc đang ẩn giao diện. */}
      <ObjectLabels items={CATALOG} register={registerLabelElement} />
      <ObjectLabels items={systemLabelItems} register={systemLabels.register} />
      <ObjectLabels items={starLabelItems} register={createdStarLabels.register} />
      {exploring && !cinematic && (
        <>
          <AppToolbar />
          {openPanel === 'settings' && <AppSettingsPanel />}
          {openPanel === 'layers' && <AppLayersPanel />}
          {openPanel === 'effects' && <AppEffectsPanel />}
          {openPanel === 'search' && <AppSearch />}
          {openPanel === 'library' && <AppLibraryPanel />}
          {openPanel === 'create' && <AppCreationStudio />}
          {openPanel === 'about' && <AboutPanel onClose={closePanel} />}
          <AppRestorePrompt />
          <AppInspector />
          <AppContextMenu />
          {inSystem && <AppTimeline />}
          <CameraModeHud />
        </>
      )}
      {exploring && cinematic && <CinematicOverlay />}
      {phase === 'intro' && !uiHidden && (
        <IntroSkipButton onSkip={() => getCameraRig()?.skipFlight()} />
      )}
      {!uiHidden && <ToastStack />}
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
      {uiHidden && phase !== 'splash' && <HiddenUiHint />}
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
