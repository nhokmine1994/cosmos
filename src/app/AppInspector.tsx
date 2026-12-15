import { focusAny } from '@/app/navigation'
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
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useSelectionStore } from '@/stores/useSelectionStore'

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

/** Ghép Inspector với đối tượng đang chọn. */
export function AppInspector() {
  const selectedId = useSelectionStore((s) => s.selectedId)
  const collapsed = useSelectionStore((s) => s.inspectorCollapsed)
  const setCollapsed = useSelectionStore((s) => s.setInspectorCollapsed)
  const bookmarked = useLibraryStore((s) => (selectedId ? s.bookmarks.includes(selectedId) : false))
  const object = selectedId ? getCatalogObject(selectedId) : undefined
  const cameraLy = useCameraDistanceLy(object?.position)
  if (!object) return null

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
      name={object.name}
      subtitle={`${KIND_LABEL[object.kind]} · ${object.type}`}
      rows={rows}
      description={object.description}
      dataClassLabels={DATA_CLASS_LABEL}
      collapsed={collapsed}
      bookmarked={bookmarked}
      onToggleCollapsed={() => setCollapsed(!collapsed)}
      onClose={() => selectObject(null)}
      onFocus={() => focusAny(object.id)}
      onToggleBookmark={() => toggleBookmark(object.id)}
    />
  )
}
