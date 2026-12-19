import { ExoplanetsPanel } from '@/components/panels/ExoplanetsPanel'
import {
  enterExoSystem,
  EXO_SYSTEMS,
  exoIllustrationNote,
  planetCount,
} from '@/features/exoplanets'
import { formatLightYears } from '@/features/objects'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'

/** Danh sách các hệ hành tinh có thật, từ gần tới xa; bấm là bay vào hệ. */
export function AppExoplanetsPanel() {
  const close = useUiStore((s) => s.closePanel)
  const current = useAppStore((s) => (s.viewMode === 'solar-system' ? s.systemHost : null))
  return (
    <ExoplanetsPanel
      onClose={close}
      note={exoIllustrationNote()}
      items={EXO_SYSTEMS.map((s) => ({
        id: s.id,
        name: s.name,
        color: s.color,
        detail: `${planetCount(s.planets.length)} · ${formatLightYears(s.distanceLy)}`,
        current: s.id === current,
      }))}
      onPick={(id) => {
        close()
        enterExoSystem(id)
      }}
    />
  )
}
