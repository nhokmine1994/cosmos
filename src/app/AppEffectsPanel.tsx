import { EffectsPanel } from '@/components/panels/EffectsPanel'
import { QUALITY_PRESETS, useRenderQuality } from '@/engine/quality'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'
import { t } from '@/i18n'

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
      bloomStatusNote = t(
        'Bloom đang tắt vì chất lượng đồ hoạ ở mức Thấp.',
        'Bloom is off because graphics quality is Low.',
      )
    } else if (reduced) {
      bloomStatusNote = t(
        'Bloom đang tạm tắt vì hệ thống tự giảm chi tiết để giữ 60 FPS.',
        'Bloom is temporarily off while detail is reduced to hold 60 FPS.',
      )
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
          label: t('Quầng sáng sao & thiên hà', 'Star & galaxy glow'),
          hint: t(
            'Ánh sáng khuếch tán của đĩa thiên hà và hào quang sao chủ trong hệ.',
            "Diffuse light of the galactic disc and the host star's halo in a system.",
          ),
          checked: effects.starGlow,
          onChange: (v) => setEffect('starGlow', v),
        },
        {
          id: 'cosmicDust',
          label: t('Bụi vũ trụ', 'Cosmic dust'),
          hint: t(
            'Các dải bụi tối dọc nhánh xoắn ốc che bớt ánh sáng phía sau.',
            'Dark dust lanes along the spiral arms that dim the light behind them.',
          ),
          checked: effects.cosmicDust,
          onChange: (v) => setEffect('cosmicDust', v),
        },
        {
          id: 'atmosphereGlow',
          label: t('Khí quyển hành tinh', 'Planet atmospheres'),
          hint: t(
            'Viền khí quyển tán xạ (Fresnel) quanh Trái Đất và hành tinh có khí quyển.',
            'Scattering atmosphere rim (Fresnel) around Earth and planets with atmospheres.',
          ),
          checked: effects.atmosphereGlow,
          onChange: (v) => setEffect('atmosphereGlow', v),
        },
      ]}
    />
  )
}
