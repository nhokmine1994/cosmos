import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { getCameraRig } from '@/engine/camera'
import { registerScenePass } from '@/engine/rendering'
import { simClock } from '@/engine/time'
import { t } from '@/i18n'
import { useAppStore } from '@/stores/useAppStore'
import { isSkyActive, useSkyStore } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'
import { groundColorAt, loadBrightStars, loadMilkyWay, loadMoonTexture } from '../loader'
import { registerSkyFrame } from '../site'
import { hideSkyLabels } from '../view/skyLabelLayout'
import { SkyView } from '../view/SkyView'

/** Chu kỳ báo số liệu cho giao diện (ms). */
const READOUT_INTERVAL_MS = 150

/** Bầu trời nhìn từ mặt đất. Luôn gắn nhưng không tính, không vẽ, không tải gì khi chưa vào chế độ. */
export function SkyScene() {
  const gl = useThree((s) => s.gl)
  const active = useSkyStore((s) => s.active)
  const place = useSkyStore((s) => s.place)
  const view = useMemo(() => new SkyView(), [])
  const loaded = useRef({ stars: false, moon: false, milkyWay: false })
  const lastReadout = useRef(0)

  useEffect(() => registerSkyFrame((out) => out.copy(view.frame)), [view])

  useEffect(() => {
    if (!active) {
      hideSkyLabels()
      return
    }
    const done = loaded.current
    let cancelled = false
    if (!done.stars) {
      loadBrightStars().then(
        (rows) => {
          view.setStars(rows)
          done.stars = true
        },
        () => {
          if (cancelled) return
          const message = t(
            'Chưa tải được danh mục sao. Thoát rồi vào lại để thử lần nữa.',
            'Could not load the star catalogue. Exit and enter again to retry.',
          )
          useUiStore.getState().notify(message, 'sky-stars')
        },
      )
    }
    if (!done.moon) {
      loadMoonTexture().then(
        (texture) => {
          gl.initTexture(texture)
          view.setMoonTexture(texture)
          done.moon = true
        },
        // Không có ảnh: Mặt Trăng vẫn hiện đúng pha, chỉ thiếu vân.
        () => {},
      )
    }
    if (!done.milkyWay) {
      loadMilkyWay().then(
        (texture) => {
          gl.initTexture(texture)
          view.setMilkyWay(texture)
          done.milkyWay = true
        },
        // Không có bản đồ: chỉ thiếu dải Ngân Hà.
        () => {},
      )
    }
    return () => {
      cancelled = true
    }
  }, [active, view, gl])

  useEffect(() => {
    if (!active) return
    let cancelled = false
    void groundColorAt(place.lat, place.lon).then((rgb) => {
      if (!cancelled) view.setGround(rgb)
    })
    return () => {
      cancelled = true
    }
  }, [active, place, view])

  useEffect(
    () =>
      registerScenePass({
        active: isSkyActive,
        render: (state) => {
          const { uiHidden } = useUiStore.getState()
          const { layers, sizeScale } = useAppStore.getState().settings
          view.render(state, {
            stars: layers.stars,
            labels: layers.labels && !uiHidden,
            directions: !uiHidden,
            enlarged: sizeScale === 'exaggerated',
          })
        },
      }),
    [view],
  )

  // Ưu tiên −1: sau đồng hồ mô phỏng, trước camera (camera đọc hệ tại chỗ).
  useFrame(() => {
    const sky = useSkyStore.getState()
    if (!sky.active) return
    view.update(simClock.ms, sky.place.lat, sky.place.lon)
    const now = performance.now()
    const look = getCameraRig()?.getSkyLook()
    const s = view.state
    if (!look || !s || now - lastReadout.current < READOUT_INTERVAL_MS) return
    lastReadout.current = now
    sky.setReadout({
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
