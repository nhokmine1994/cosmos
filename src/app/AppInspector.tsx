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
import {
  CAMERA_DISTANCE_REFRESH_MS,
  useCameraDistanceLy,
  useInspectorChrome,
} from './inspectorHooks'
import { objectSubtitle } from './objectInfo'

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
  const object = getCatalogObject(selectedId)
  if (object) return <CatalogInspector key={selectedId} object={object} />
  const body = bodyById(selectedId)
  if (body) return <BodyInspector key={selectedId} body={body} />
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
      : [{ label: 'Cách Mặt Trời', value: formatAu(sunAu), dataClass: positionClass }]),
    ...(body.id === 'earth'
      ? []
      : [{ label: 'Cách Trái Đất', value: formatAu(earthAu), dataClass: positionClass }]),
    ...(body.planet
      ? []
      : [
          {
            label: 'Chu kỳ tự quay',
            value: `${formatDays(rotation)}${rotation < 0 ? ' (ngược)' : ''}`,
            dataClass: 'observed' as const,
          },
        ]),
    ...bodyFacts(body).map((f) => ({ label: f.label, value: f.value, dataClass: f.class })),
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
      label: 'Cách Mặt Trời',
      value: object.id === 'sun' ? '—' : formatLightYears(object.distanceFromSunLy),
      dataClass: object.id === 'sun' ? undefined : 'observed',
    },
    {
      label: 'Cách tâm thiên hà',
      value: formatLightYears(object.distanceFromCenterLy),
      dataClass: 'derived',
    },
    { label: 'Cách camera', value: cameraLy === null ? '…' : formatLightYears(cameraLy) },
    ...(object.galactic
      ? [
          {
            label: 'Toạ độ thiên hà',
            value: `l ${object.galactic.l.toFixed(2)}°, b ${object.galactic.b.toFixed(2)}°`,
            dataClass: 'observed' as const,
          },
        ]
      : []),
    ...object.facts.map((f) => ({ label: f.label, value: f.value, dataClass: f.class })),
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
          ? [{ label: 'Vào Hệ Mặt Trời', onClick: enterSolarSystem }]
          : undefined
      }
    />
  )
}
