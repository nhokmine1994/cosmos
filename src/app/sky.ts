import { getCameraRig } from '@/engine/camera'
import { simClock } from '@/engine/time'
import { requestLocationFor } from '@/features/my-location/locate'
import { nextDarkOrBright, skyFrame } from '@/features/sky-view'
import { t } from '@/i18n'
import { useAppStore } from '@/stores/useAppStore'
import { useLocationStore } from '@/stores/useLocationStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useSimStore } from '@/stores/useSimStore'
import { DEFAULT_SKY_PLACE, useSkyStore, type SkyPlace } from '@/stores/useSkyStore'
import { useSurfaceStore } from '@/stores/useSurfaceStore'
import { useUiStore } from '@/stores/useUiStore'

/** Ngẩng vừa phải: vẫn thấy chân trời để biết mình đang đứng trên mặt đất. */
const START_ALT = 20

/** Thời gian trôi nhanh hơn mức này (giây mô phỏng / giây) thì ngày đêm nhấp nháy. */
export const MAX_SKY_RATE = 3_600

function enter(place: SkyPlace, az: number) {
  const rig = getCameraRig()
  const ui = useUiStore.getState()
  if (!rig || ui.phase !== 'explore') return
  ui.closePanel()
  ui.setFactsOpen(false)
  useSelectionStore.getState().closeContextMenu()
  useSkyStore.getState().enter(place)
  rig.enterSky({ frame: skyFrame, look: { az, alt: START_ALT } })
}

/** Phía bầu trời có Mặt Trăng, hành tinh đi qua: hướng Nam ở Bắc bán cầu, hướng Bắc ở Nam bán cầu. */
const planetSide = (lat: number) => (lat >= 0 ? 180 : 0)

function groundPoint(): { lat: number; lon: number; heading: number } | null {
  const s = useSurfaceStore.getState()
  return s.grounded ? { lat: s.lat, lon: s.lon, heading: s.heading } : null
}

/** Nút trên thanh mặt đất: đứng ngay tại điểm đang zoom tới, giữ hướng đang nhìn. */
export function openSkyHere() {
  const p = groundPoint()
  if (p) enter({ lat: p.lat, lon: p.lon, kind: 'spot' }, p.heading)
}

/** Nút trên toolbar: vị trí của tôi (nếu phiên này đã cho phép) → điểm đang zoom tới → Hà Nội. */
export function openSky() {
  const me = useLocationStore.getState().location
  if (me) {
    enter({ lat: me.lat, lon: me.lon, kind: 'mine' }, planetSide(me.lat))
    return
  }
  if (groundPoint()) openSkyHere()
  else enter(DEFAULT_SKY_PLACE, planetSide(DEFAULT_SKY_PLACE.lat))
}

export function closeSky() {
  getCameraRig()?.exitSky()
}

/** Trong chế độ ngắm trời: chuyển chỗ đứng về vị trí người dùng (hỏi quyền nếu chưa có). */
export function standAtMyLocation() {
  const go = ({ lat, lon }: { lat: number; lon: number }) => {
    if (useSkyStore.getState().active) useSkyStore.getState().setPlace({ lat, lon, kind: 'mine' })
  }
  const me = useLocationStore.getState().location
  if (me) {
    go(me)
    return
  }
  requestLocationFor({
    title: t('Đứng tại vị trí của bạn?', 'Stand at your location?'),
    message: t(
      'Trình duyệt sẽ hỏi quyền dùng vị trí. COSMOS chỉ dùng để tính bầu trời ở chỗ bạn: toạ độ nằm trong tab này, không được lưu và không gửi đi; tải lại trang là quên.',
      'Your browser will ask for permission. COSMOS only uses your location to work out your sky: the coordinates stay in this tab, are never saved or sent, and are forgotten on reload.',
    ),
    onFix: go,
  })
}

/** Nhảy thời gian tới lúc trời tối hẳn / sáng rõ gần nhất tại chỗ đang đứng. */
export function jumpToNight(night: boolean) {
  const { active, place } = useSkyStore.getState()
  if (!active) return
  const next = nextDarkOrBright(simClock.ms, place.lat, place.lon, night)
  useSimStore.getState().jumpTo(next.ms)
  if (next.reached) return
  useUiStore
    .getState()
    .notify(
      night
        ? t(
            'Mùa này ở đây trời không tối hẳn; đây là lúc tối nhất trong 24 giờ tới.',
            'It never gets fully dark here at this time of year; this is the darkest moment in the next 24 hours.',
          )
        : t(
            'Mùa này ở đây Mặt Trời không mọc; đây là lúc sáng nhất trong 24 giờ tới.',
            'The Sun does not rise here at this time of year; this is the brightest moment in the next 24 hours.',
          ),
      'sky-time',
    )
}

/**
 * Đang tua nhanh mà vào chế độ ngắm trời thì về tốc độ thật; thoát thì trả lại, trừ khi người dùng
 * đã tự đổi tốc độ. Trả về hàm huỷ theo dõi.
 */
export function watchSkyRate(): () => void {
  let saved: number | null = null
  return useSkyStore.subscribe((s, prev) => {
    if (s.active === prev.active) return
    const { settings, updateSettings } = useAppStore.getState()
    if (s.active) {
      if (Math.abs(settings.timeScale) <= MAX_SKY_RATE) return
      saved = settings.timeScale
      updateSettings({ timeScale: 1 })
    } else if (saved !== null) {
      if (settings.timeScale === 1) updateSettings({ timeScale: saved })
      saved = null
    }
  })
}
