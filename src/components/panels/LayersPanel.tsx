import { Panel } from './Panel'
import type { ToggleOption } from './SettingsPanel'
import { t } from '@/i18n'

interface LayersPanelProps {
  layers: readonly ToggleOption[]
  onReset: () => void
  onClose: () => void
}

/** Bảng bật/tắt lớp hiển thị. Chỉ hiển thị, dữ liệu do nơi gọi đưa vào. */
export function LayersPanel({ layers, onReset, onClose }: LayersPanelProps) {
  return (
    <Panel title={t('Lớp hiển thị', 'Layers')} onClose={onClose}>
      <div className="flex flex-col gap-3">
        {layers.map((t) => (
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
