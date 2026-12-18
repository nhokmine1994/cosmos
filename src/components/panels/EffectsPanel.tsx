import { Panel } from './Panel'
import type { ToggleOption } from './SettingsPanel'
import { t } from '@/i18n'

interface EffectsPanelProps {
  bloomEnabled: boolean
  bloomIntensity: number
  bloomStatusNote?: string
  onBloomEnabledChange: (enabled: boolean) => void
  onBloomIntensityChange: (intensity: number) => void
  effects: readonly ToggleOption[]
  onReset: () => void
  onClose: () => void
}

/**
 * Bảng bật/tắt từng nhóm hiệu ứng hình ảnh và điều chỉnh cường độ Bloom.
 * Chỉ hiển thị, dữ liệu do nơi gọi đưa vào.
 */
export function EffectsPanel({
  bloomEnabled,
  bloomIntensity,
  bloomStatusNote,
  onBloomEnabledChange,
  onBloomIntensityChange,
  effects,
  onReset,
  onClose,
}: EffectsPanelProps) {
  const pct = Math.round(bloomIntensity * 100)
  return (
    <Panel title={t('Hiệu ứng', 'Effects')} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={bloomEnabled}
              onChange={(e) => onBloomEnabledChange(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-sky-400"
            />
            <span>
              <span className="block text-white/85">
                {t('Bloom (hào quang sáng)', 'Bloom (bright glow)')}
              </span>
              <span className="block text-xs text-white/45">
                {t(
                  'Quầng sáng mềm quanh sao sáng, lõi thiên hà và Mặt Trời, có nén chống cháy sáng.',
                  'Soft glow around bright stars, the galactic core and the Sun, with highlight compression.',
                )}
              </span>
            </span>
          </label>
          <div className="mt-2.5 pl-7">
            <div className="flex items-center justify-between text-xs text-white/60">
              <label htmlFor="cosmos-bloom-intensity">{t('Cường độ', 'Intensity')}</label>
              <span className="text-white/80 tabular-nums">{pct}%</span>
            </div>
            <input
              id="cosmos-bloom-intensity"
              type="range"
              min={0}
              max={150}
              step={5}
              value={pct}
              disabled={!bloomEnabled}
              onChange={(e) => onBloomIntensityChange(Number(e.target.value) / 100)}
              className="mt-1 h-1.5 w-full cursor-pointer accent-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
            />
            {bloomStatusNote && (
              <p className="mt-1.5 text-[11px] text-amber-300/85">{bloomStatusNote}</p>
            )}
          </div>
        </div>

        {effects.map((t) => (
          <label key={t.id} className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={t.checked}
              onChange={(e) => t.onChange(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-sky-400"
            />
            <span>
              <span className="block text-white/85">{t.label}</span>
              <span className="block text-xs text-white/45">{t.hint}</span>
            </span>
          </label>
        ))}
      </div>

      <button
        type="button"
        onClick={onReset}
        className="mt-4 w-full rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/75 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
      >
        {t('Khôi phục mặc định', 'Reset to defaults')}
      </button>
    </Panel>
  )
}
