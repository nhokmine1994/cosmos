import { SettingsPanel, type QualityOption } from '@/components/panels/SettingsPanel'
import { QUALITY_PRESETS, QUALITY_STEPS, useRenderQuality } from '@/engine/quality'
import { STAR_COUNT_BY_QUALITY } from '@/features/galaxy'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'
import type { QualityLevel } from '@/types/app'
import { useCoarsePointer } from '@/hooks/useLayout'
import { BUTTON } from '@/components/creation/fields'
import { replayOnboarding } from './onboarding'
import { AppKeyBindings } from './AppKeyBindings'
import { formatNumber, LANGS, t, type Lang } from '@/i18n'

function qualityLabel(id: QualityLevel): string {
  return id === 'low'
    ? t('Thấp', 'Low')
    : id === 'medium'
      ? t('Trung bình', 'Medium')
      : t('Cao', 'High')
}

/** Mô tả từ chính bảng cài đặt sẵn, để giao diện không lệch với thông số thật. */
function qualityOptions(): QualityOption<QualityLevel>[] {
  return (['low', 'medium', 'high'] as const).map((id) => {
    const p = QUALITY_PRESETS[id]
    const stars = formatNumber(STAR_COUNT_BY_QUALITY[id])
    return {
      id,
      label: qualityLabel(id),
      detail: `${stars} ${t('sao', 'stars')} · ${p.bloom ? t('có bloom', 'bloom') : t('không bloom', 'no bloom')} · ${Math.round(p.resolutionScale * 100)}% ${t('độ phân giải', 'resolution')}`,
    }
  })
}

/** Tên ngôn ngữ viết bằng chính ngôn ngữ đó (không dịch). */
const LANGUAGE_NAMES: Record<Lang, string> = { vi: 'Tiếng Việt', en: 'English' }

/** Ghép bảng Settings với store cài đặt. */
export function AppSettingsPanel() {
  const settings = useAppStore((s) => s.settings)
  const update = useAppStore((s) => s.updateSettings)
  const close = useUiStore((s) => s.closePanel)
  const level = useRenderQuality((s) => s.level)
  const step = useRenderQuality((s) => s.step)
  const maxLevel = QUALITY_STEPS.length - 1
  const coarse = useCoarsePointer()

  const adaptiveStatus = settings.adaptiveQuality
    ? level === 0
      ? t(
          'Chất lượng thích ứng: Đang ở mức tối đa (100%).',
          'Adaptive quality: at full quality (100%).',
        )
      : t(
          `Chất lượng thích ứng: Đang tự giảm (bậc ${level}/${maxLevel} · ${Math.round(step.resolutionScale * 100)}% độ phân giải${step.detail === 'reduced' ? ' · tạm tắt bloom & giảm sao' : ''}).`,
          `Adaptive quality: reducing (step ${level}/${maxLevel} · ${Math.round(step.resolutionScale * 100)}% resolution${step.detail === 'reduced' ? ' · bloom off & fewer stars' : ''}).`,
        )
    : undefined

  return (
    <SettingsPanel
      quality={settings.quality}
      qualityOptions={qualityOptions()}
      language={settings.language}
      languages={LANGS.map((id: Lang) => ({ id, label: LANGUAGE_NAMES[id] }))}
      onLanguageChange={(language) => update({ language })}
      onQualityChange={(quality) => update({ quality })}
      adaptiveStatus={adaptiveStatus}
      onClose={close}
      toggles={[
        {
          id: 'adaptive',
          label: t('Tự giảm chất lượng khi FPS thấp', 'Lower quality automatically when FPS drops'),
          hint: t(
            'Hạ độ phân giải, rồi bloom và số sao khi GPU quá tải; nâng lại khi ổn định.',
            'Lowers resolution, then bloom and star count when the GPU is overloaded; restores when stable.',
          ),
          checked: settings.adaptiveQuality,
          onChange: (adaptiveQuality) => update({ adaptiveQuality }),
        },
        {
          id: 'earth-detail',
          label: t('Trái Đất chi tiết', 'Detailed Earth'),
          hint: t(
            'Khi xuống gần Trái Đất, tải ảnh vệ tinh (EOX) và địa hình (AWS) qua mạng. Tắt để tiết kiệm dữ liệu.',
            'Near Earth, streams satellite imagery (EOX) and terrain (AWS). Turn off to save data.',
          ),
          checked: settings.earthDetail,
          onChange: (earthDetail) => update({ earthDetail }),
        },
        {
          id: 'reduced-motion',
          label: t('Giảm chuyển động', 'Reduce motion'),
          hint: t(
            'Camera ít trôi hơn, bỏ hiệu ứng bay vào khi mở app.',
            'Less camera drift, no intro flight when the app opens.',
          ),
          checked: settings.reducedMotion,
          onChange: (reducedMotion) => update({ reducedMotion }),
        },
      ]}
    >
      <button
        type="button"
        onClick={replayOnboarding}
        className={`${BUTTON} mt-4 w-full pointer-coarse:py-3.5`}
      >
        {t('Xem lại giới thiệu', 'Replay the tour')}
      </button>
      {!coarse && <AppKeyBindings />}
    </SettingsPanel>
  )
}
