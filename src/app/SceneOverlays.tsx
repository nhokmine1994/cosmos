import { OverlayLayer } from '@/engine/rendering'
import { DEFAULT_GALAXY, GalacticGrid } from '@/features/galaxy'
import { CreatedStarMarkers } from '@/features/creation'
import { ExoStarMarkers } from '@/features/exoplanets'
import { CATALOG, CatalogMarkers } from '@/features/objects'
import { NearbyStarMarkers } from '@/features/nearby-stars'
import { useAppStore } from '@/stores/useAppStore'
import { useSkyStore } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'
import { PointerSelection } from './PointerSelection'

/**
 * Phần tử "giao diện trong không gian" (vẽ đè sau hậu kỳ): marker thiên thể, vòng chọn, lưới.
 * Ẩn cùng giao diện (phím H) để chỉ còn không gian 3D.
 */
export function SceneOverlays() {
  const grid = useAppStore((s) => s.settings.layers.grid)
  const sky = useSkyStore((s) => s.active)
  const active = useUiStore((s) => s.phase === 'explore' && !s.uiHidden) && !sky
  return (
    <>
      <PointerSelection />
      <OverlayLayer>
        <group visible={grid && active}>
          <GalacticGrid radius={DEFAULT_GALAXY.radius} />
        </group>
        <CatalogMarkers objects={CATALOG} />
        <CreatedStarMarkers />
        <NearbyStarMarkers />
        <ExoStarMarkers />
      </OverlayLayer>
    </>
  )
}
