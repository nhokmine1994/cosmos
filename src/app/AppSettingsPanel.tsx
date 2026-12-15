import { SettingsPanel, type QualityOption } from '@/components/panels/SettingsPanel'
import { QUALITY_PRESETS } from '@/engine/quality'
import { STAR_COUNT_BY_QUALITY } from '@/features/galaxy'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'
import type { QualityLevel } from '@/types/app'

const LABELS: Record<QualityLevel, string> = { low: 'Thấp', medium: 'Trung bình', high: 'Cao' }

/** Mô tả từ chính bảng cài đặt sẵn, để giao diện không lệch với thông số thật. */
const QUALITY_OPTIONS: QualityOption<QualityLevel>[] = (['low', 'medium', 'high'] as const).map(
  (id) => {
    const p = QUALITY_PRESETS[id]
    const stars = STAR_COUNT_BY_QUALITY[id].toLocaleString('vi-VN')
    return {
      id,
      label: LABELS[id],
      detail: `${stars} sao · ${p.bloom ? 'có bloom' : 'không bloom'} · ${Math.round(p.resolutionScale * 100)}% độ phân giải`,
    }
  },
)

/** Ghép bảng Settings với store cài đặt. */
export function AppSettingsPanel() {
  const settings = useAppStore((s) => s.settings)
  const update = useAppStore((s) => s.updateSettings)
  const close = useUiStore((s) => s.closePanel)

  return (
    <SettingsPanel
      quality={settings.quality}
      qualityOptions={QUALITY_OPTIONS}
      onQualityChange={(quality) => update({ quality })}
      onClose={close}
      toggles={[
        {
          id: 'adaptive',
          label: 'Tự giảm chất lượng khi FPS thấp',
          hint: 'Hạ độ phân giải, rồi bloom và số sao khi GPU quá tải; nâng lại khi ổn định.',
          checked: settings.adaptiveQuality,
          onChange: (adaptiveQuality) => update({ adaptiveQuality }),
        },
        {
          id: 'reduced-motion',
          label: 'Giảm chuyển động',
          hint: 'Camera ít trôi hơn, bỏ hiệu ứng bay vào khi mở app.',
          checked: settings.reducedMotion,
          onChange: (reducedMotion) => update({ reducedMotion }),
        },
      ]}
    />
  )
}
