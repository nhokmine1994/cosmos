import { HalfFloatType, WebGLRenderTarget } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { registerSystemNavigator, systemViewpoint } from '@/engine/camera'
import { useRenderQuality } from '@/engine/quality'
import { registerPickSource } from '@/engine/picking'
import { photoFrame } from '@/engine/capture'
import { registerOverlayPass, registerScenePass } from '@/engine/rendering'
import { simClock } from '@/engine/time'
import { EarthSurfaceView } from '@/features/earth-surface'
import { useAppStore } from '@/stores/useAppStore'
import { displayedCreations } from '@/stores/useCreationStore'
import { useLocationStore } from '@/stores/useLocationStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useSimStore } from '@/stores/useSimStore'
import { isSkyActive } from '@/stores/useSkyStore'
import { useSurfaceStore } from '@/stores/useSurfaceStore'
import { useUiStore } from '@/stores/useUiStore'
import { SOLAR_MODEL } from '../model/solarSystem'
import { buildSystemModel } from '../model/systemModel'
import { createTextureService, type TextureService } from '../textures/textureLoader'
import { SolarSystemView } from '../view/SolarSystemView'

/** Ngưỡng chia ô mặt đất (px mỗi texel ảnh) theo mức chất lượng: lớn hơn = ít ô, ít tải hơn. */
const EARTH_TEXEL_PX = { low: 2.6, medium: 2, high: 1.5 } as const
/** Tua nhanh hơn 1–6 giờ mô phỏng mỗi giây: chuyển sang ánh sáng ổn định (tránh nhấp nháy ngày đêm). */
const STEADY_FROM = 3_600
const STEADY_FULL = 6 * 3_600
/** Chu kỳ báo trạng thái bề mặt cho giao diện (ms). */
const STATUS_INTERVAL_MS = 250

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

  // Bề mặt Trái Đất chi tiết: điện thoại dùng bộ nhớ đệm nhỏ hơn.
  useEffect(() => {
    const surface = new EarthSurfaceView(gl, window.matchMedia('(pointer: coarse)').matches)
    // Hai đường vẽ (bloom bật: vào target; tắt: thẳng ra canvas) dùng hai bản shader khác nhau.
    const probe = new WebGLRenderTarget(1, 1, { type: HalfFloatType })
    surface.prewarm(probe)
    surface.prewarm(null)
    probe.dispose()
    view.attachEarthSurface(surface)
    const timer = setInterval(
      () => useSurfaceStore.getState().setStatus(surface.stats()),
      STATUS_INTERVAL_MS,
    )
    return () => {
      clearInterval(timer)
      view.attachEarthSurface(null)
      surface.dispose()
    }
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
        const rate = useSimStore.getState().playing ? Math.abs(settings.timeScale) : 0
        const reduced = useRenderQuality.getState().step.detail === 'reduced'
        view.render(state, {
          orbits: layers.orbits && !ui.uiHidden,
          labels: layers.labels && !ui.uiHidden && ui.phase === 'explore' && !isSkyActive(),
          starGlow: effects.starGlow,
          atmosphereGlow: effects.atmosphereGlow,
          // Ảnh chụp giữ chấm hành tinh và quỹ đạo, bỏ vòng chọn / rê chuột.
          selectedId: photoFrame.active ? null : sel.selectedId,
          hoveredId: photoFrame.active ? null : sel.hoveredId,
          earthTexelPx: settings.earthDetail
            ? EARTH_TEXEL_PX[settings.quality] * (reduced ? 1.4 : 1)
            : null,
          pin: useLocationStore.getState().marked ? useLocationStore.getState().location : null,
          steadyLight: Math.min(1, Math.max(0, (rate - STEADY_FROM) / (STEADY_FULL - STEADY_FROM))),
        })
      },
    })
    const offOverlay = registerOverlayPass((state) => {
      if (!view.isVisible()) return
      if (useUiStore.getState().uiHidden || isSkyActive()) view.markers.hide()
      else view.renderMarkers(state)
    })
    const offPick = registerPickSource(() =>
      view.isVisible() && !isSkyActive() ? view.markers.candidates : [],
    )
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
    const { sizeScale, earthDetail } = useAppStore.getState().settings
    view.update(simClock.ms, delta, sizeScale === 'exaggerated', earthDetail)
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
