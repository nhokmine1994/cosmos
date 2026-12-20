import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { registerPickSource } from '@/engine/picking'
import { StarGlowField } from '@/features/creation/view/StarGlowField'
import { MarkerField, type MarkerObject } from '@/features/objects'
import { useAppStore } from '@/stores/useAppStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { isSkyActive } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'
import { exoStarLabels } from '../labels'
import { STANDALONE_EXO_STARS } from '../model'

/** Điểm sáng của các sao có hành tinh chưa có sẵn trong app. Đặt trong cảnh chính (trước bloom). */
export function ExoStarGlows() {
  const field = useMemo(() => {
    const f = new StarGlowField()
    f.setStars(
      STANDALONE_EXO_STARS.map((s) => ({
        id: s.id,
        position: s.position,
        color: s.color,
        luminosity: s.star.luminositySolar,
        glow: 0.15,
      })),
    )
    return f
  }, [])
  useEffect(() => () => field.dispose(), [field])

  useFrame(({ camera, gl }) => {
    const app = useAppStore.getState()
    field.update(
      camera,
      gl.getPixelRatio(),
      app.viewMode === 'solar-system' ? app.systemHost : null,
      app.settings.layers.exoplanets,
    )
  })
  return <primitive object={field.group} />
}

/** Marker, nhãn và chọn của các sao đó (ẩn khi đang ở trong một hệ). Đặt trong OverlayLayer. */
export function ExoStarMarkers() {
  const field = useMemo(
    () =>
      new MarkerField(
        STANDALONE_EXO_STARS.map((s): MarkerObject => ({
          id: s.id,
          name: s.name,
          kind: 'star',
          position: s.position,
          color: s.color,
          prominence: 0.1,
          sizeLy: 0,
        })),
        exoStarLabels,
        'exoplanets',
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
        ui.phase === 'explore' && !ui.uiHidden && !isSkyActive() && app.viewMode !== 'solar-system',
      hiddenId: null,
      layers: app.settings.layers,
      selectedId: sel.selectedId,
      hoveredId: sel.hoveredId,
    })
  })
  return <points geometry={field.geometry} material={field.material} frustumCulled={false} />
}
