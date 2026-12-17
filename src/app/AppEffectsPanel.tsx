import { EffectsPanel } from '@/components/panels/EffectsPanel'
import { QUALITY_PRESETS, useRenderQuality } from '@/engine/quality'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'

/** Ghép bảng Hiệu ứng với store cài đặt và trạng thái chất lượng render. */
export function AppEffectsPanel() {
  const effects = useAppStore((s) => s.settings.effects)
  const quality = useAppStore((s) => s.settings.quality)
  const setEffect = useAppStore((s) => s.setEffect)
  const resetEffects = useAppStore((s) => s.resetEffects)
  const close = useUiStore((s) => s.closePanel)
  const reduced = useRenderQuality((s) => s.step.detail === 'reduced')

  let bloomStatusNote: string | undefined
  if (effects.bloom) {
    if (!QUALITY_PRESETS[quality].bloom) {
      bloomStatusNote = 'Bloom đang tắt vì chất lượng đồ hoạ ở mức Thấp.'
    } else if (reduced) {
      bloomStatusNote = 'Bloom đang tạm tắt vì hệ thống tự giảm chi tiết để giữ 60 FPS.'
    }
  }

  return (
    <EffectsPanel
      bloomEnabled={effects.bloom}
      bloomIntensity={effects.bloomIntensity}
      bloomStatusNote={bloomStatusNote}
      onBloomEnabledChange={(v) => setEffect('bloom', v)}
      onBloomIntensityChange={(v) => setEffect('bloomIntensity', v)}
      onReset={resetEffects}
      onClose={close}
      effects={[
        {
          id: 'starGlow',
          label: 'Quầng sáng sao & thiên hà',
          hint: 'Ánh sáng khuếch tán của đĩa thiên hà và hào quang sao chủ trong hệ.',
          checked: effects.starGlow,
          onChange: (v) => setEffect('starGlow', v),
        },
        {
          id: 'cosmicDust',
          label: 'Bụi vũ trụ',
          hint: 'Các dải bụi tối dọc nhánh xoắn ốc che bớt ánh sáng phía sau.',
          checked: effects.cosmicDust,
          onChange: (v) => setEffect('cosmicDust', v),
        },
        {
          id: 'atmosphereGlow',
          label: 'Khí quyển hành tinh',
          hint: 'Viền khí quyển tán xạ (Fresnel) quanh Trái Đất và hành tinh có khí quyển.',
          checked: effects.atmosphereGlow,
          onChange: (v) => setEffect('atmosphereGlow', v),
        },
      ]}
    />
  )
}
