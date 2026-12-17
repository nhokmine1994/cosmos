import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { registerSystemNavigator, systemViewpoint } from '@/engine/camera'
import { registerPickSource } from '@/engine/picking'
import { registerOverlayPass, registerScenePass } from '@/engine/rendering'
import { simClock } from '@/engine/time'
import { useAppStore } from '@/stores/useAppStore'
import { displayedCreations } from '@/stores/useCreationStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'
import { SOLAR_MODEL } from '../model/solarSystem'
import { buildSystemModel } from '../model/systemModel'
import { createTextureService, type TextureService } from '../textures/textureLoader'
import { SolarSystemView } from '../view/SolarSystemView'

/**
 * Cảnh hệ sao (Hệ Mặt Trời hoặc hệ tự tạo): cảnh AU riêng vẽ qua lượt vẽ cảnh của pipeline (sau
 * thiên hà, trước bloom), marker qua lượt vẽ đè. Luôn gắn (texture sinh nền + shader biên dịch sẵn)
 * để lần đầu vào không giật. Mô hình hệ dựng lại khi đổi sao chủ hoặc đối tượng tự tạo đổi.
 */
export function SolarSystem() {
  const gl = useThree((s) => s.gl)
  const view = useMemo(() => new SolarSystemView(), [])
  const texturesRef = useRef<TextureService | null>(null)
  /** Chỉ tải ảnh / sinh texture khi người dùng đang ở trong hoặc đang bay vào một hệ sao. */
  const canLoadRef = useRef(false)

  useEffect(() => {
    const textures = createTextureService(gl, (key, t) => view.setTexture(key, t))
    texturesRef.current = textures
    view.setTextureRequester((key) => {
      if (canLoadRef.current) textures.request(key)
    })
    return () => {
      texturesRef.current = null
      canLoadRef.current = false
      view.setTextureRequester(() => {})
      textures.dispose()
    }
  }, [view, gl])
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
        const settings = useAppStore.getState().settings
        const { layers, effects } = settings
        view.render(state, {
          orbits: layers.orbits && !ui.uiHidden,
          labels: layers.labels && !ui.uiHidden && ui.phase === 'explore',
          starGlow: effects.starGlow,
          atmosphereGlow: effects.atmosphereGlow,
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
  const modelKey = useRef({ host: '', creations: null as unknown }).current
  useFrame((_, delta) => {
    const creations = displayedCreations()
    const host = systemViewpoint.host
    let modelChanged = false
    if (host !== modelKey.host || creations !== modelKey.creations) {
      modelKey.host = host
      modelKey.creations = creations
      // Sao chủ đã bị xoá: giữ hệ rỗng của nó (camera tự ra khỏi hệ).
      const model = buildSystemModel(host, creations) ?? SOLAR_MODEL
      if (model !== view.model) {
        view.setModel(model)
        modelChanged = true
      }
    }
    view.update(simClock.ms, delta, useAppStore.getState().settings.sizeScale === 'exaggerated')
    const inSystem = systemViewpoint.active || view.isVisible()
    const enteredNow = inSystem && !canLoadRef.current
    canLoadRef.current = inSystem
    if (enteredNow || (inSystem && modelChanged)) {
      const svc = texturesRef.current
      if (svc) for (const key of view.textureKeys()) svc.request(key)
    }
    if (!view.isVisible()) view.markers.hide()
  }, -1)

  useEffect(() => () => view.dispose(), [view])
  return null
}
