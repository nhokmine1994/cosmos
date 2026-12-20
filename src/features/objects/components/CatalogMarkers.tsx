import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { registerPickSource } from '@/engine/picking'
import { useAppStore } from '@/stores/useAppStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { isSkyActive } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CatalogObject } from '@/types/celestial'
import { MarkerField } from '../MarkerField'

interface CatalogMarkersProps {
  objects: readonly CatalogObject[]
}

/**
 * Marker cho thiên thể trong danh mục (một draw call), vòng chọn / rê chuột và nhãn.
 * Đăng ký ứng viên chọn; xử lý click/hover chung ở PointerSelection. Đặt trong OverlayLayer.
 */
export function CatalogMarkers({ objects }: CatalogMarkersProps) {
  const field = useMemo(() => new MarkerField(objects), [objects])

  useEffect(() => registerPickSource(() => field.candidates), [field])

  useFrame((state, delta) => {
    const ui = useUiStore.getState()
    const app = useAppStore.getState()
    const sel = useSelectionStore.getState()
    field.update(state, delta, {
      active: ui.phase === 'explore' && !ui.uiHidden && !isSkyActive(),
      hiddenId: app.viewMode === 'solar-system' ? app.systemHost : null,
      layers: app.settings.layers,
      selectedId: sel.selectedId,
      hoveredId: sel.hoveredId,
    })
  })

  useEffect(() => () => field.dispose(), [field])

  return <points geometry={field.geometry} material={field.material} frustumCulled={false} />
}
