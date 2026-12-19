import { InspectorPanel, type InspectorRow } from '@/components/panels/InspectorPanel'
import {
  enterExoSystem,
  exoPlanetDescription,
  exoPlanetRows,
  exoStarDescription,
  exoStarRows,
  getExoSystem,
  type ExoPlanet,
  type ExoSystem,
} from '@/features/exoplanets'
import { formatLightYears } from '@/features/objects'
import { useAppStore } from '@/stores/useAppStore'
import { t } from '@/i18n'
import { focusAny } from './navigation'
import { useCameraDistanceLy, useInspectorChrome } from './inspectorHooks'
import { objectSubtitle } from './objectInfo'

/** Sao chủ của một hệ hành tinh có thật (chỉ đọc). */
export function ExoStarInspector({ system }: { system: ExoSystem }) {
  const chrome = useInspectorChrome(system.id, system.name)
  const inside = useAppStore((s) => s.viewMode === 'solar-system' && s.systemHost === system.id)
  const cameraLy = useCameraDistanceLy(inside ? undefined : system.position)
  const rows: InspectorRow[] = [
    {
      label: t('Cách Mặt Trời', 'From the Sun'),
      value: formatLightYears(system.distanceLy),
      dataClass: 'observed',
    },
    ...(inside
      ? []
      : [
          {
            label: t('Cách camera', 'From camera'),
            value: cameraLy === null ? '…' : formatLightYears(cameraLy),
          },
        ]),
    ...exoStarRows(system),
  ]
  return (
    <InspectorPanel
      {...chrome}
      name={system.name}
      subtitle={objectSubtitle(system.id) ?? ''}
      rows={rows}
      description={exoStarDescription(system)}
      extraActions={[
        {
          label: inside ? t('Xem toàn hệ', 'View whole system') : t('Vào hệ', 'Enter system'),
          onClick: () => enterExoSystem(system.id),
        },
      ]}
    />
  )
}

/** Hành tinh có thật ngoài Hệ Mặt Trời: số liệu kèm nguồn, phần minh hoạ nói rõ. */
export function ExoPlanetInspector({ planet }: { planet: ExoPlanet }) {
  const chrome = useInspectorChrome(planet.id, planet.name)
  const host = getExoSystem(planet.hostId)!
  return (
    <InspectorPanel
      {...chrome}
      name={planet.name}
      subtitle={objectSubtitle(planet.id) ?? ''}
      rows={exoPlanetRows(planet)}
      description={exoPlanetDescription(planet)}
      extraActions={[
        {
          label: t('Xem toàn hệ', 'View whole system'),
          onClick: () => enterExoSystem(host.id),
        },
        { label: t('Tới sao chủ', 'Go to its star'), onClick: () => focusAny(host.id) },
      ]}
    />
  )
}
