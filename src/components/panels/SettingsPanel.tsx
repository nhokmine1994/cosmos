import { Panel } from './Panel'

export interface QualityOption<T extends string> {
  id: T
  label: string
  /** Mô tả ngắn thông số (vd. "200.000 sao · không bloom · 75% độ phân giải"). */
  detail: string
}

export interface ToggleOption {
  id: string
  label: string
  hint: string
  checked: boolean
  onChange: (checked: boolean) => void
}

interface SettingsPanelProps<T extends string> {
  quality: T
  qualityOptions: readonly QualityOption<T>[]
  onQualityChange: (quality: T) => void
  toggles: readonly ToggleOption[]
  adaptiveStatus?: string
  onClose: () => void
}

/** Bảng cài đặt: chất lượng đồ hoạ + các công tắc. Chỉ hiển thị, dữ liệu do nơi gọi đưa vào. */
export function SettingsPanel<T extends string>({
  quality,
  qualityOptions,
  onQualityChange,
  toggles,
  adaptiveStatus,
  onClose,
}: SettingsPanelProps<T>) {
  const current = qualityOptions.find((o) => o.id === quality)

  return (
    <Panel title="Cài đặt" onClose={onClose}>
      <fieldset>
        <legend className="mb-2 text-white/70">Chất lượng đồ hoạ</legend>
        <div
          role="radiogroup"
          aria-label="Chất lượng đồ hoạ"
          className="grid grid-cols-3 overflow-hidden rounded-lg border border-white/15"
        >
          {qualityOptions.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={o.id === quality}
              onClick={() => onQualityChange(o.id)}
              className={`px-2 py-1.5 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none focus-visible:ring-inset ${
                o.id === quality ? 'bg-white/20 text-white' : 'text-white/65 hover:bg-white/10'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
        {current && <p className="mt-2 text-xs text-white/50">{current.detail}</p>}
      </fieldset>

      <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-3">
        {toggles.map((t) => (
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
        {adaptiveStatus && (
          <p className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-white/65">
            {adaptiveStatus}
          </p>
        )}
      </div>
    </Panel>
  )
}
