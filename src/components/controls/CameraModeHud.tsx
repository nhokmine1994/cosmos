import { useAppStore } from '@/stores/useAppStore'
import type { CameraMode } from '@/types/app'

const MODES: { id: CameraMode; label: string }[] = [
  { id: 'orbit', label: 'Orbit' },
  { id: 'free', label: 'Free' },
]

const HELP: Record<CameraMode, string> = {
  orbit: 'Kéo trái: xoay · Kéo phải: pan · Lăn: zoom · A/D Q/E W/S · R: về tâm',
  free: 'WASD: bay · Q/E: xuống/lên · Shift: nhanh · Kéo trái: nhìn · Kéo phải: pan · Lăn: tiến/lùi',
}

/** Bảng chọn chế độ camera + gợi ý phím (UI thuần, chỉ đọc/ghi store). */
export function CameraModeHud() {
  const mode = useAppStore((s) => s.cameraMode)
  const setMode = useAppStore((s) => s.setCameraMode)

  return (
    <div className="pointer-events-none fixed bottom-4 left-4 flex flex-col gap-2 text-xs text-white/80 select-none">
      <div
        role="radiogroup"
        aria-label="Chế độ camera"
        className="pointer-events-auto flex w-fit overflow-hidden rounded-md border border-white/15 bg-black/50 backdrop-blur"
      >
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`px-3 py-1.5 transition-colors ${
              mode === m.id ? 'bg-white/20 text-white' : 'hover:bg-white/10'
            }`}
          >
            {m.label}
          </button>
        ))}
        <span className="border-l border-white/15 px-2 py-1.5 text-white/50">C</span>
      </div>
      <p className="max-w-md text-white/55">{HELP[mode]}</p>
    </div>
  )
}
