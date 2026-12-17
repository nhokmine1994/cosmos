import { followAny } from '@/app/navigation'
import { useAppStore } from '@/stores/useAppStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CameraMode } from '@/types/app'

type InteractiveMode = Exclude<CameraMode, 'cinematic'>

const MODES: { id: InteractiveMode; label: string }[] = [
  { id: 'orbit', label: 'Orbit' },
  { id: 'free', label: 'Free' },
  { id: 'follow', label: 'Follow' },
  { id: 'top', label: 'Top' },
  { id: 'side', label: 'Side' },
]

const HELP: Record<InteractiveMode, string> = {
  orbit: 'Kéo trái: xoay · Kéo phải: pan · Lăn: zoom · A/D Q/E W/S · R: về tâm',
  free: 'WASD: bay · Q/E: xuống/lên · Shift: nhanh · Kéo trái: nhìn · Kéo phải: pan · Lăn: tiến/lùi',
  follow: 'Bám sát đối tượng (giữ pha chiếu sáng khi tua) · Kéo trái: xoay góc · Lăn: zoom',
  top: 'Nhìn từ trên xuống (khoá góc nghiêng) · Kéo trái / A/D: xoay ngang · Kéo phải: pan · Lăn: zoom',
  side: 'Nhìn ngang mặt phẳng đĩa/quỹ đạo (khoá góc nghiêng) · Kéo trái / A/D: xoay ngang · Kéo phải: pan · Lăn: zoom',
}

/** Bảng chọn chế độ camera + gợi ý phím. Ẩn khi đang chạy Cinematic Mode. */
export function CameraModeHud() {
  const mode = useAppStore((s) => s.cameraMode)
  const viewMode = useAppStore((s) => s.viewMode)
  const setMode = useAppStore((s) => s.setCameraMode)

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
      useUiStore.getState().notify('Chọn một thiên thể trước để bật chế độ Follow.', 'follow')
      return
    }
    setMode(next)
  }

  return (
    <div className="pointer-events-none fixed bottom-4 left-4 flex flex-col gap-2 text-xs text-white/80 select-none">
      <div
        role="radiogroup"
        aria-label="Chế độ camera"
        className="pointer-events-auto flex w-fit overflow-hidden rounded-md border border-white/15 bg-black/70"
      >
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            onClick={() => handleSelect(m.id)}
            className={`px-2.5 py-1.5 transition-colors focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none focus-visible:ring-inset ${
              mode === m.id ? 'bg-white/20 text-white' : 'hover:bg-white/10'
            }`}
          >
            {m.label}
          </button>
        ))}
        <span
          title="Nhấn C để chuyển nhanh Orbit / Free"
          className="border-l border-white/15 px-2 py-1.5 text-white/50"
        >
          C
        </span>
      </div>
      <p className="max-w-lg text-white/55">{HELP[mode]}</p>
    </div>
  )
}
