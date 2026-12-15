import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { registerSystemNavigator } from '@/engine/camera'
import { registerPickSource } from '@/engine/picking'
import { registerOverlayPass, registerScenePass } from '@/engine/rendering'
import { simClock } from '@/engine/time'
import { useAppStore } from '@/stores/useAppStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'
import { loadPlanetTextures } from '../textures/textureLoader'
import { SolarSystemView } from '../view/SolarSystemView'

/**
 * Hệ Mặt Trời: cảnh AU riêng vẽ qua lượt vẽ cảnh của pipeline (sau thiên hà, trước bloom), marker
 * qua lượt vẽ đè. Luôn gắn (texture sinh nền + shader biên dịch sẵn) để lần đầu vào không giật.
 */
export function SolarSystem() {
  const gl = useThree((s) => s.gl)
  const view = useMemo(() => new SolarSystemView(), [])

  useEffect(
    () => loadPlanetTextures(view.textureKeys(), gl, (key, t) => view.setTexture(key, t)),
    [view, gl],
  )
  // Biên dịch shader ngay lúc khởi động (đang ở màn hình chào), không phải lúc chuyển cảnh.
  useEffect(() => {
    gl.compile(view.scene, view.camera)
  }, [view, gl])

  useEffect(() => {
    registerSystemNavigator(view.navigator)
    return () => registerSystemNavigator(null)
  }, [view])

  useEffect(() => {
    const offScene = registerScenePass({
      active: () => view.isVisible(),
      render: (state) => {
        const sel = useSelectionStore.getState()
        const ui = useUiStore.getState()
        const layers = useAppStore.getState().settings.layers
        view.render(state, {
          orbits: layers.orbits && !ui.uiHidden,
          labels: layers.labels && !ui.uiHidden && ui.phase === 'explore',
          selectedId: sel.selectedId,
          hoveredId: sel.hoveredId,
        })
      },
    })
    const offOverlay = registerOverlayPass((state) => {
      if (!view.isVisible()) return
      if (useUiStore.getState().uiHidden) view.markers.hide()
      else view.renderMarkers(state)
    })
    const offPick = registerPickSource(() => (view.isVisible() ? view.markers.candidates : []))
    return () => {
      offScene()
      offOverlay()
      offPick()
    }
  }, [view])

  // Ưu tiên −1: sau đồng hồ mô phỏng, trước camera (camera bám theo vị trí thiên thể).
  useFrame((_, delta) => {
    view.update(simClock.ms, delta, useAppStore.getState().settings.sizeScale === 'exaggerated')
    if (!view.isVisible()) view.markers.hide()
  }, -1)

  useEffect(() => () => view.dispose(), [view])
  return null
}
