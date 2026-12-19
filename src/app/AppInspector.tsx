import { enterSolarSystem } from '@/app/navigation'
import { useEffect, useState } from 'react'
import { InspectorPanel, type InspectorRow } from '@/components/panels/InspectorPanel'
import { formatLightYears, getCatalogObject, KIND_LABEL } from '@/features/objects'
import {
  bodyById,
  bodyDistances,
  bodyFacts,
  formatAu,
  formatDays,
  rotationPeriodDays,
  type SystemBody,
} from '@/features/solar-system'
import { simClock } from '@/engine/time'
import { useAppStore } from '@/stores/useAppStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import type { CatalogObject } from '@/types/celestial'
import { CreatedInspector } from './AppCreatedInspector'
import { ExoPlanetInspector, ExoStarInspector } from './AppExoInspector'
import { GaiaInspector } from './AppGaiaInspector'
import { getExoPlanet, getExoSystem } from '@/features/exoplanets'
import { getGaiaStar } from '@/features/nearby-stars'
import {
  CAMERA_DISTANCE_REFRESH_MS,
  useCameraDistanceLy,
  useInspectorChrome,
} from './inspectorHooks'
import { objectSubtitle } from './objectInfo'
import { t } from '@/i18n'
import { factLabel, factValue } from '@/i18n/data'

/** Khoảng cách theo thời gian mô phỏng (thiên thể chuyển động) — làm mới định kỳ. */
function useBodyDistances(id: string) {
  const [distances, setDistances] = useState(() => bodyDistances(id, simClock.ms))
  useEffect(() => {
    const tick = () => setDistances(bodyDistances(id, simClock.ms))
    const timer = setInterval(tick, CAMERA_DISTANCE_REFRESH_MS)
    return () => clearInterval(timer)
  }, [id])
  return distances
}

/** Ghép Inspector với đối tượng đang chọn (danh mục thiên hà hoặc Hệ Mặt Trời). */
export function AppInspector() {
  const selectedId = useSelectionStore((s) => s.selectedId)
  if (!selectedId) return null
  const exo = getExoSystem(selectedId)
  if (exo) return <ExoStarInspector key={selectedId} system={exo} />
  const exoPlanet = getExoPlanet(selectedId)
  if (exoPlanet) return <ExoPlanetInspector key={selectedId} planet={exoPlanet} />
  const object = getCatalogObject(selectedId)
  if (object) return <CatalogInspector key={selectedId} object={object} />
  const body = bodyById(selectedId)
  if (body) return <BodyInspector key={selectedId} body={body} />
  const gaia = getGaiaStar(selectedId)
  if (gaia) return <GaiaInspector key={selectedId} star={gaia} />
  return <CreatedInspector key={selectedId} id={selectedId} />
}

function BodyInspector({ body }: { body: SystemBody }) {
  const chrome = useInspectorChrome(body.id, body.name)
  const { sunAu, earthAu } = useBodyDistances(body.id)
  const positionClass = body.moon?.orbit.phaseClass ?? 'derived'
  const rotation = rotationPeriodDays(body)
  const rows: InspectorRow[] = [
    ...(body.kind === 'sun'
      ? []
      : [
          {
            label: t('Cách Mặt Trời', 'From the Sun'),
            value: formatAu(sunAu),
            dataClass: positionClass,
          },
        ]),
    ...(body.id === 'earth'
      ? []
      : [
          {
            label: t('Cách Trái Đất', 'From Earth'),
            value: formatAu(earthAu),
            dataClass: positionClass,
          },
        ]),
    ...(body.planet
      ? []
      : [
          {
            label: t('Chu kỳ tự quay', 'Rotation period'),
            value: `${formatDays(rotation)}${rotation < 0 ? t(' (ngược)', ' (retrograde)') : ''}`,
            dataClass: 'observed' as const,
          },
        ]),
    ...bodyFacts(body).map((f) => ({
      label: factLabel(f.label),
      value: factValue(f.value),
      dataClass: f.class,
    })),
  ]
  return (
    <InspectorPanel
      {...chrome}
      name={body.name}
      subtitle={objectSubtitle(body.id) ?? ''}
      rows={rows}
      description={body.planet?.description ?? body.moon?.description ?? ''}
    />
  )
}

function CatalogInspector({ object }: { object: CatalogObject }) {
  const chrome = useInspectorChrome(object.id, object.name)
  const inSystem = useAppStore((s) => s.viewMode === 'solar-system')
  const cameraLy = useCameraDistanceLy(object.position)

  const rows: InspectorRow[] = [
    {
      label: t('Cách Mặt Trời', 'From the Sun'),
      value: object.id === 'sun' ? '—' : formatLightYears(object.distanceFromSunLy),
      dataClass: object.id === 'sun' ? undefined : 'observed',
    },
    {
      label: t('Cách tâm thiên hà', 'From galactic centre'),
      value: formatLightYears(object.distanceFromCenterLy),
      dataClass: 'derived',
    },
    {
      label: t('Cách camera', 'From camera'),
      value: cameraLy === null ? '…' : formatLightYears(cameraLy),
    },
    ...(object.galactic
      ? [
          {
            label: t('Toạ độ thiên hà', 'Galactic coordinates'),
            value: `l ${object.galactic.l.toFixed(2)}°, b ${object.galactic.b.toFixed(2)}°`,
            dataClass: 'observed' as const,
          },
        ]
      : []),
    ...object.facts.map((f) => ({
      label: factLabel(f.label),
      value: factValue(f.value),
      dataClass: f.class,
    })),
  ]

  return (
    <InspectorPanel
      {...chrome}
      name={object.name}
      subtitle={`${KIND_LABEL[object.kind]} · ${object.type}`}
      rows={rows}
      description={object.description}
      extraActions={
        object.id === 'sun' && !inSystem
          ? [{ label: t('Vào Hệ Mặt Trời', 'Enter the Solar System'), onClick: enterSolarSystem }]
          : undefined
      }
    />
  )
}
