import { enterSolarSystem, focusAny } from '@/app/navigation'
import { useEffect, useState } from 'react'
import { InspectorPanel, type InspectorRow } from '@/components/panels/InspectorPanel'
import { getCameraRig } from '@/engine/camera'
import {
  DATA_CLASS_LABEL,
  formatLightYears,
  getCatalogObject,
  KIND_LABEL,
  selectObject,
  toggleBookmark,
} from '@/features/objects'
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
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import type { CatalogObject } from '@/types/celestial'
import { objectSubtitle } from './objectInfo'

/** Chu kỳ cập nhật khoảng cách tới camera (ms) — đủ mượt cho chữ, không re-render mỗi frame. */
const CAMERA_DISTANCE_REFRESH_MS = 250
/** 1 đơn vị cảnh = 100 năm ánh sáng. */
const LY_PER_UNIT = 100

function useCameraDistanceLy(position: readonly [number, number, number] | undefined) {
  const [distance, setDistance] = useState<number | null>(null)
  useEffect(() => {
    if (!position) return
    const tick = () => {
      const pose = getCameraRig()?.getPose()
      if (!pose) return
      const [x, y, z] = pose.position
      setDistance(Math.hypot(x - position[0], y - position[1], z - position[2]) * LY_PER_UNIT)
    }
    tick()
    const id = setInterval(tick, CAMERA_DISTANCE_REFRESH_MS)
    return () => clearInterval(id)
  }, [position])
  return distance
}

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
  return body ? <BodyInspector key={selectedId} body={body} /> : null
}

function useInspectorChrome(id: string, name: string) {
  const collapsed = useSelectionStore((s) => s.inspectorCollapsed)
  const setCollapsed = useSelectionStore((s) => s.setInspectorCollapsed)
  const bookmarked = useLibraryStore((s) => s.bookmarks.includes(id))
  return {
    collapsed,
    bookmarked,
    dataClassLabels: DATA_CLASS_LABEL,
    onToggleCollapsed: () => setCollapsed(!collapsed),
    onClose: () => selectObject(null),
    onFocus: () => focusAny(id),
    onToggleBookmark: () => toggleBookmark(id, name),
  }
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
      extraAction={
        object.id === 'sun' && !inSystem
          ? { label: 'Vào Hệ Mặt Trời', onClick: enterSolarSystem }
          : undefined
      }
    />
  )
}
