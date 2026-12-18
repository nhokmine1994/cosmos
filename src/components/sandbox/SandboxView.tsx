import type { ReactNode } from 'react'
import { PauseIcon, PlayIcon, ResetTimeIcon } from '@/components/toolbar/icons'
import { t } from '@/i18n'

export interface SandboxOption {
  id: string
  label: string
}

interface SandboxViewProps {
  presets: SandboxOption[]
  presetId: string
  presetDescription: string
  onPreset: (id: string) => void
  running: boolean
  onToggleRun: () => void
  onReset: () => void
  speeds: number[]
  speed: number
  onSpeed: (s: number) => void
  masses: SandboxOption[]
  massId: string
  onMass: (id: string) => void
  trails: boolean
  onTrails: (on: boolean) => void
  count: number
  maxCount: number
  time: number
  drift: number
  onClose: () => void
  /** Canvas mô phỏng. */
  children: ReactNode
}

const btn =
  'rounded-md px-2.5 py-1.5 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none pointer-coarse:min-h-10 pointer-coarse:min-w-10'

/** Màn hình hộp cát trọng lực: canvas + thanh điều khiển (không có logic mô phỏng). */
export function SandboxView(p: SandboxViewProps) {
  const driftPct = p.drift * 100
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Hộp cát trọng lực n-body', 'N-body gravity sandbox')}
      className="fixed inset-0 z-50 bg-black text-sm text-white/85 select-none"
    >
      {p.children}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-lg border border-white/10 bg-black/70 p-1.5 backdrop-blur">
          <label className="sr-only" htmlFor="sandbox-preset">
            {t('Kịch bản', 'Scenario')}
          </label>
          <select
            id="sandbox-preset"
            value={p.presetId}
            onChange={(e) => p.onPreset(e.target.value)}
            className="rounded-md border border-white/15 bg-black px-2 py-1.5 text-xs pointer-coarse:min-h-10"
          >
            {p.presets.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={p.onToggleRun}
            aria-label={p.running ? t('Tạm dừng', 'Pause') : t('Chạy', 'Play')}
            className={`${btn} bg-white/10 hover:bg-white/20`}
          >
            {p.running ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button
            type="button"
            onClick={p.onReset}
            aria-label={t('Đặt lại kịch bản', 'Reset scenario')}
            className={`${btn} bg-white/10 hover:bg-white/20`}
          >
            <ResetTimeIcon />
          </button>
          <div
            role="radiogroup"
            aria-label={t('Tốc độ', 'Speed')}
            className="flex overflow-hidden rounded-md border border-white/15"
          >
            {p.speeds.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={s === p.speed}
                onClick={() => p.onSpeed(s)}
                className={`${btn} rounded-none ${s === p.speed ? 'bg-white/20 text-white' : 'hover:bg-white/10'}`}
              >
                {s}×
              </button>
            ))}
          </div>
          <div
            role="radiogroup"
            aria-label={t('Vật thể thả vào', 'Body to drop')}
            className="flex overflow-hidden rounded-md border border-white/15"
          >
            {p.masses.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={m.id === p.massId}
                onClick={() => p.onMass(m.id)}
                className={`${btn} rounded-none ${m.id === p.massId ? 'bg-white/20 text-white' : 'hover:bg-white/10'}`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-1.5 px-1 text-xs">
            <input
              type="checkbox"
              checked={p.trails}
              onChange={(e) => p.onTrails(e.target.checked)}
              className="h-4 w-4 accent-sky-400"
            />
            {t('Vệt', 'Trails')}
          </label>
          <button
            type="button"
            onClick={p.onClose}
            aria-label={t('Đóng hộp cát', 'Close sandbox')}
            className={`${btn} ml-auto bg-white/10 text-base leading-none hover:bg-white/20`}
          >
            ×
          </button>
        </div>
        <p className="max-w-xl px-1 text-[11px] text-white/50">
          {p.presetDescription}{' '}
          {t(
            'Chạm: thả vật thể quỹ đạo tròn · Kéo: thả kèm vận tốc · Lăn / chụm 2 ngón: zoom.',
            'Tap: drop a body on a circular orbit · Drag: drop with velocity · Wheel / pinch: zoom.',
          )}
        </p>
      </div>
      <div className="pointer-events-none absolute bottom-0 left-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] font-mono text-[11px] text-white/60">
        <div>
          {t('Vật thể', 'Bodies')}: {p.count}/{p.maxCount}
        </div>
        <div>t = {p.time.toFixed(1)}</div>
        <div className={driftPct > 1 ? 'text-amber-300' : ''}>
          ΔE/E₀ = {driftPct < 0.001 ? '<0.001' : driftPct.toFixed(3)}%
        </div>
        <div className="text-white/35">
          {t('Tính trong Web Worker · G = 1', 'Computed in a Web Worker · G = 1')}
        </div>
      </div>
    </div>
  )
}
