import { followAny } from '@/app/navigation'
import { useCoarsePointer } from '@/hooks/useLayout'
import { useKeyLabel } from '@/hooks/useKeyLabel'
import { useAppStore } from '@/stores/useAppStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useSurfaceStore } from '@/stores/useSurfaceStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CameraMode } from '@/types/app'
import { t } from '@/i18n'
import { touchHelp } from './touchHelp'

type InteractiveMode = Exclude<CameraMode, 'cinematic'>

const MODES: { id: InteractiveMode; label: string }[] = [
  { id: 'orbit', label: 'Orbit' },
  { id: 'free', label: 'Free' },
  { id: 'follow', label: 'Follow' },
  { id: 'top', label: 'Top' },
  { id: 'side', label: 'Side' },
]

/** Gợi ý điều khiển theo chế độ (tên phím lấy theo phím tắt hiện tại). */
function helpText(mode: InteractiveMode, k: (id: string) => string): string {
  const move = `${k('left')}/${k('right')} ${k('down')}/${k('up')} ${k('forward')}/${k('back')}`
  switch (mode) {
    case 'orbit':
      return t(
        `Kéo trái: xoay 360° · Kéo phải: pan · Lăn: zoom · ${move} · ${k('recenter')}: về tâm`,
        `Left drag: rotate 360° · Right drag: pan · Wheel: zoom · ${move} · ${k('recenter')}: recenter`,
      )
    case 'free':
      return t(
        `${k('forward')}${k('left')}${k('back')}${k('right')}: bay · ${k('down')}/${k('up')}: xuống/lên · ${k('boost')}: nhanh · Kéo trái: nhìn · Kéo phải: pan · Lăn: tiến/lùi`,
        `${k('forward')}${k('left')}${k('back')}${k('right')}: fly · ${k('down')}/${k('up')}: down/up · ${k('boost')}: boost · Left drag: look · Right drag: pan · Wheel: forward/back`,
      )
    case 'follow':
      return t(
        'Bám sát đối tượng (giữ pha chiếu sáng khi tua) · Kéo trái: xoay góc · Lăn: zoom',
        'Tracks the object (keeps its lighting phase while time runs) · Left drag: rotate · Wheel: zoom',
      )
    case 'top':
      return t(
        `Nhìn từ trên xuống (khoá góc nghiêng) · Kéo trái / ${k('left')}/${k('right')}: xoay ngang · Kéo phải: pan · Lăn: zoom`,
        `Looking straight down (tilt locked) · Left drag / ${k('left')}/${k('right')}: turn · Right drag: pan · Wheel: zoom`,
      )
    case 'side':
      return t(
        `Nhìn ngang mặt phẳng đĩa/quỹ đạo (khoá góc nghiêng) · Kéo trái / ${k('left')}/${k('right')}: xoay ngang · Kéo phải: pan · Lăn: zoom`,
        `Edge-on view of the disc/orbital plane (tilt locked) · Left drag / ${k('left')}/${k('right')}: turn · Right drag: pan · Wheel: zoom`,
      )
  }
}

/** Gợi ý khi đang ở gần mặt Trái Đất (camera mặt đất, xem SurfaceCameraModel). */
function groundHelp(coarse: boolean, k: (id: string) => string): string {
  return coarse
    ? t(
        '1 ngón: kéo mặt đất · Chụm: zoom · 2 ngón kéo: nghiêng / xoay, vuốt lên nữa: ngắm trời',
        'One finger: move the ground · Pinch: zoom · Two-finger drag: tilt / turn, keep swiping up: the sky',
      )
    : t(
        `Kéo trái: di chuyển · Kéo phải: nghiêng / xoay · Lăn: zoom · ${k('left')}/${k('right')} ${k('down')}/${k('up')} · ${k('recenter')}: hướng Bắc`,
        `Left drag: move · Right drag: tilt / turn · Wheel: zoom · ${k('left')}/${k('right')} ${k('down')}/${k('up')} · ${k('recenter')}: face north`,
      )
}

/** Bảng chọn chế độ camera + gợi ý phím. Ẩn khi đang chạy Cinematic Mode. */
export function CameraModeHud() {
  const mode = useAppStore((s) => s.cameraMode)
  const viewMode = useAppStore((s) => s.viewMode)
  const setMode = useAppStore((s) => s.setCameraMode)
  const coarse = useCoarsePointer()
  const grounded = useSurfaceStore((s) => s.grounded)
  const k = useKeyLabel()

  if (mode === 'cinematic') return null

  const handleSelect = (next: InteractiveMode) => {
    if (next === 'follow') {
      const selectedId = useSelectionStore.getState().selectedId
      if (selectedId) {
        followAny(selectedId)
        return
      }
      if (viewMode === 'solar-system') {
        setMode('follow')
        return
      }
      useUiStore
        .getState()
        .notify(
          t(
            'Chọn một thiên thể trước để bật chế độ Follow.',
            'Select an object first to use Follow mode.',
          ),
          'follow',
        )
      return
    }
    setMode(next)
  }

  return (
    <div className="phone:bottom-auto phone-p:top-2 phone-p:left-2 phone-l:top-2 phone-l:left-[calc(4.25rem+env(safe-area-inset-left))] pointer-events-none fixed bottom-4 left-4 flex flex-col gap-2 text-xs text-white/80 select-none max-xl:top-4 max-xl:bottom-auto">
      <div
        role="radiogroup"
        aria-label={t('Chế độ camera', 'Camera mode')}
        className="pointer-events-auto flex w-fit overflow-hidden rounded-md border border-white/15 bg-black/70"
      >
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            onClick={() => handleSelect(m.id)}
            className={`phone:px-2 phone-p:max-[385px]:px-1.5 px-2.5 py-1.5 transition-colors focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none focus-visible:ring-inset pointer-coarse:py-2.5 ${
              mode === m.id ? 'bg-white/20 text-white' : 'hover:bg-white/10'
            }`}
          >
            {m.label}
          </button>
        ))}
        {!coarse && (
          <span
            title={t(
              `Nhấn ${k('cameraMode')} để chuyển nhanh Orbit / Free`,
              `Press ${k('cameraMode')} to toggle Orbit / Free`,
            )}
            className="border-l border-white/15 px-2 py-1.5 text-white/50"
          >
            {k('cameraMode')}
          </span>
        )}
      </div>
      <p className="phone:hidden max-w-lg text-white/55">
        {grounded ? groundHelp(coarse, k) : coarse ? touchHelp() : helpText(mode, k)}
      </p>
    </div>
  )
}
