import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Vector3 } from 'three'
import { registerPickSource } from '@/engine/picking'
import { MarkerField, SUN_POSITION, type MarkerObject } from '@/features/objects'
import { useAppStore } from '@/stores/useAppStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { isSkyActive } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'
import { nearbyLabels } from '../labels'
import { loadNearbyStars, useNearbyStars } from '../loader'
import { colorFromTeff, colorHex, SELECTABLE_GAIA_STARS, teffFromBpRp } from '../model'
import { NearbyStarField, nearbyFade } from '../NearbyStarField'

const SUN = new Vector3(...SUN_POSITION)
/** Bắt đầu tải dữ liệu khi camera vào trong bán kính này quanh Mặt Trời (đv cảnh). */
const LOAD_DISTANCE = 30
/** Marker + nhãn sao có tên chỉ hiện khi camera đủ gần Mặt Trời (đv cảnh). */
const MARKER_DISTANCE = 1.5

function cameraToSun(position: Vector3): number {
  return position.distanceTo(SUN)
}

/** Điểm sáng sao lân cận (Gaia DR3) trong cảnh chính — tải file tĩnh khi lại gần Mặt Trời. */
export function NearbyStars() {
  const stars = useNearbyStars((s) => s.stars)
  const field = useMemo(() => new NearbyStarField(), [])

  useEffect(() => field.setStars(stars), [field, stars])
  useEffect(() => () => field.dispose(), [field])

  useFrame(({ camera, gl }) => {
    const app = useAppStore.getState()
    const on = app.settings.layers.nearbyStars && app.viewMode !== 'solar-system'
    const d = cameraToSun(camera.position)
    if (on && d < LOAD_DISTANCE) loadNearbyStars()
    field.update(gl.getPixelRatio(), on ? nearbyFade(d) : 0)
  })

  return <primitive object={field.points} />
}

/** Marker, nhãn và chọn của các sao có tên. Đặt trong OverlayLayer. */
export function NearbyStarMarkers() {
  const field = useMemo(
    () =>
      new MarkerField(
        SELECTABLE_GAIA_STARS.map((s): MarkerObject => ({
          id: s.id,
          name: s.name,
          kind: 'star',
          position: s.position,
          color: colorHex(colorFromTeff(teffFromBpRp(s.bpRp ?? 2.5))),
          prominence: 0,
          sizeLy: 0,
        })),
        nearbyLabels,
        'nearbyStars',
      ),
    [],
  )

  useEffect(() => registerPickSource(() => field.candidates), [field])
  useEffect(() => () => field.dispose(), [field])

  useFrame((state, delta) => {
    const ui = useUiStore.getState()
    const app = useAppStore.getState()
    const sel = useSelectionStore.getState()
    field.update(state, delta, {
      active:
        ui.phase === 'explore' &&
        !ui.uiHidden &&
        !isSkyActive() &&
        app.viewMode !== 'solar-system' &&
        cameraToSun(state.camera.position) < MARKER_DISTANCE,
      hiddenId: null,
      layers: app.settings.layers,
      selectedId: sel.selectedId,
      hoveredId: sel.hoveredId,
    })
  })

  return <points geometry={field.geometry} material={field.material} frustumCulled={false} />
}
