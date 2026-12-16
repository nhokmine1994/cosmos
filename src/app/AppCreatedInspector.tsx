import {
  InspectorPanel,
  type InspectorAction,
  type InspectorRow,
} from '@/components/panels/InspectorPanel'
import { createdEntity, createdName, createdRows, createdSubtitle } from '@/features/creation'
import {
  duplicateCreated,
  enterCreatedSystem,
  openEdit,
  requestDelete,
} from '@/features/creation/actions'
import { formatLightYears, SUN_POSITION } from '@/features/objects'
import { useAppStore } from '@/stores/useAppStore'
import { useCreationStore } from '@/stores/useCreationStore'
import type { CreatedStar } from '@/types/creation'
import { useCameraDistanceLy, useInspectorChrome } from './inspectorHooks'

/** 1 đơn vị cảnh = 100 năm ánh sáng. */
const LY_PER_UNIT = 100

const DESCRIPTION =
  'Đối tượng do bạn tạo trong Creation Studio. Mọi số liệu là mô phỏng (ước lượng theo định luật Kepler và quan hệ khối lượng – độ sáng), không phải quan sát thực.'

function starDistanceRows(star: CreatedStar, cameraLy: number | null): InspectorRow[] {
  const [x, y, z] = star.position
  const sunLy =
    Math.hypot(x - SUN_POSITION[0], y - SUN_POSITION[1], z - SUN_POSITION[2]) * LY_PER_UNIT
  return [
    { label: 'Cách Mặt Trời', value: formatLightYears(sunLy), dataClass: 'simulated' },
    {
      label: 'Cách tâm thiên hà',
      value: formatLightYears(Math.hypot(x, y, z) * LY_PER_UNIT),
      dataClass: 'simulated',
    },
    { label: 'Cách camera', value: cameraLy === null ? '…' : formatLightYears(cameraLy) },
  ]
}

/** Inspector cho sao / hành tinh / vệ tinh tự tạo: dữ kiện mô phỏng + Sửa, Nhân bản, Xoá. */
export function CreatedInspector({ id }: { id: string }) {
  const objects = useCreationStore((s) => s.objects)
  const entity = createdEntity(id, objects)
  const name = entity ? createdName(entity) : id
  const chrome = useInspectorChrome(id, name)
  const star = entity?.kind === 'star' ? entity.object : undefined
  const host = useAppStore((s) => (s.viewMode === 'solar-system' ? s.systemHost : null))
  const cameraLy = useCameraDistanceLy(star?.position)
  if (!entity) return null

  const rows: InspectorRow[] = [
    ...(star ? starDistanceRows(star, cameraLy) : []),
    ...createdRows(entity, objects).map((r) => ({ ...r, dataClass: 'simulated' as const })),
  ]
  // Vệ tinh sinh kèm hành tinh: sửa / xoá qua hành tinh mẹ.
  const owner = entity.object
  const actions: InspectorAction[] = [
    ...(star && host !== star.id
      ? [{ label: 'Vào hệ', onClick: () => enterCreatedSystem(star.id) }]
      : []),
    {
      label: entity.kind === 'moon' ? `Sửa ${owner.name}` : 'Sửa',
      onClick: () => openEdit(owner.id),
    },
    ...(entity.kind === 'moon'
      ? []
      : [
          { label: 'Nhân bản', onClick: () => duplicateCreated(owner.id) },
          { label: 'Xoá', onClick: () => requestDelete(owner.id), danger: true },
        ]),
  ]
  return (
    <InspectorPanel
      {...chrome}
      name={name}
      subtitle={createdSubtitle(entity)}
      rows={rows}
      description={DESCRIPTION}
      extraActions={actions}
    />
  )
}
