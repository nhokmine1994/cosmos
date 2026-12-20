import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { HalfFloatType, WebGLRenderTarget } from 'three'
import { getCameraRig, skyViewpoint } from '@/engine/camera'
import { registerSkyBackdrop } from '@/engine/rendering'
import { simClock } from '@/engine/time'
import { t } from '@/i18n'
import { useAppStore } from '@/stores/useAppStore'
import { isSkyActive, useSkyStore } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'
import { loadBrightStars, loadMilkyWay, loadMoonTexture } from '../loader'
import { hideSkyLabels } from '../view/skyLabelLayout'
import { SkyView } from '../view/SkyView'

/** Chu kỳ báo số liệu cho giao diện (ms). */
const READOUT_INTERVAL_MS = 150

type Asset = 'stars' | 'moon' | 'milkyWay'

/** Bầu trời nhìn từ mặt đất. Luôn gắn nhưng không tính, không vẽ, không tải gì khi chưa cần. */
export function SkyScene() {
  const gl = useThree((s) => s.gl)
  const active = useSkyStore((s) => s.active)
  const view = useMemo(() => new SkyView(), [])
  /** Đã tải hoặc đang tải. */
  const requested = useRef(new Set<Asset>())
  const lastReadout = useRef(0)

  const load = useMemo(() => {
    const once = <T,>(asset: Asset, start: () => Promise<T>, done: (v: T) => void) => {
      if (requested.current.has(asset)) return
      requested.current.add(asset)
      start().then(done, () => {
        requested.current.delete(asset)
        // Thiếu ảnh Mặt Trăng hay dải Ngân Hà: trời vẫn dùng được, không cần báo.
        if (asset !== 'stars' || !isSkyActive()) return
        const message = t(
          'Chưa tải được danh mục sao. Nhìn xuống đất rồi ngửa lên lại để thử lần nữa.',
          'Could not load the star catalogue. Look down and up again to retry.',
        )
        useUiStore.getState().notify(message, 'sky-stars')
      })
    }
    return () => {
      once('stars', loadBrightStars, (rows) => view.setStars(rows))
      once('moon', loadMoonTexture, (texture) => {
        gl.initTexture(texture)
        view.setMoonTexture(texture)
      })
      once('milkyWay', loadMilkyWay, (texture) => {
        gl.initTexture(texture)
        view.setMilkyWay(texture)
      })
    }
  }, [view, gl])

  // Biên dịch shader ở màn hình chào, không phải giữa lúc đang ngửa lên.
  useEffect(() => {
    const probe = new WebGLRenderTarget(1, 1, { type: HalfFloatType })
    view.prewarm(gl, probe)
    probe.dispose()
  }, [view, gl])

  useEffect(() => {
    if (active) load()
    else hideSkyLabels()
  }, [active, load])

  useEffect(
    () =>
      registerSkyBackdrop({
        fade: () => skyViewpoint.fade,
        render: (state) => {
          const { uiHidden } = useUiStore.getState()
          const { layers, sizeScale } = useAppStore.getState().settings
          const shown = !uiHidden && isSkyActive()
          view.render(state, {
            stars: layers.stars,
            labels: layers.labels && shown,
            directions: shown,
            enlarged: sizeScale === 'exaggerated',
            fade: skyViewpoint.fade,
          })
        },
      }),
    [view],
  )

  // Ưu tiên −1: sau đồng hồ mô phỏng, trước camera (camera đọc hệ tại chỗ).
  const warmed = useRef(false)
  useFrame(() => {
    if (skyViewpoint.warm !== warmed.current) {
      warmed.current = skyViewpoint.warm
      if (warmed.current) load()
    }
    if (!skyViewpoint.needed) return
    view.update(simClock.ms, skyViewpoint.lat, skyViewpoint.lon)
    skyViewpoint.frame.copy(view.frame)
    skyViewpoint.ready = true
    const now = performance.now()
    const look = getCameraRig()?.getSkyLook()
    const s = view.state
    if (!isSkyActive() || !look || !s || now - lastReadout.current < READOUT_INTERVAL_MS) return
    lastReadout.current = now
    useSkyStore.getState().setReadout({
      az: look.az,
      alt: look.alt,
      sunAlt: s.sun.alt,
      moonAlt: s.moon.alt,
      moonAz: s.moon.az,
      moonFraction: s.moon.fraction,
      moonWaxing: s.moon.waxing,
    })
  }, -1)

  useEffect(() => () => view.dispose(), [view])
  return null
}
