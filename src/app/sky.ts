import { getCameraRig } from '@/engine/camera'
import { simClock } from '@/engine/time'
import { requestLocationFor } from '@/features/my-location/locate'
import { groundDistanceKm } from '@/features/my-location/privacyView'
import { nextDarkOrBright } from '@/features/sky-view'
import { t } from '@/i18n'
import { useAppStore } from '@/stores/useAppStore'
import { useLocationStore } from '@/stores/useLocationStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useSimStore } from '@/stores/useSimStore'
import { useSkyStore, type SkyPlace } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'

/** Thời gian trôi nhanh hơn mức này (giây mô phỏng / giây) thì ngày đêm nhấp nháy. */
export const MAX_SKY_RATE = 3_600

/** Chỗ đứng cách vị trí người dùng dưới mức này (km) thì gọi là vị trí của họ, không hiện toạ độ. */
const MY_PLACE_KM = 3

export function isMyPlace(place: SkyPlace): boolean {
  const me = useLocationStore.getState().location
  return !!me && groundDistanceKm(place, me) < MY_PLACE_KM
}

/** Cúi về góc nhìn mặt đất trước khi ngửa lên. */
export function closeSky() {
  getCameraRig()?.exitSky()
}

/** Đang nhìn trời: chuyển chỗ đứng về vị trí người dùng (hỏi quyền nếu chưa có). */
export function standAtMyLocation() {
  const go = ({ lat, lon }: { lat: number; lon: number }) => {
    getCameraRig()?.moveSky(lat, lon)
  }
  const me = useLocationStore.getState().location
  if (me) {
    go(me)
    return
  }
  requestLocationFor({
    title: t('Đứng tại vị trí của bạn?', 'Stand at your location?'),
    message: t(
      'Trình duyệt sẽ hỏi quyền dùng vị trí. COSMOS chỉ dùng để tính bầu trời ở chỗ bạn: toạ độ nằm trong tab này, không được lưu và không gửi đi; tải lại trang là quên. Lưu ý: ảnh bản đồ quanh đó tải từ máy chủ của EOX và AWS, nên họ biết khu vực bạn đang xem.',
      'Your browser will ask for permission. COSMOS only uses your location to work out your sky: the coordinates stay in this tab, are never saved or sent, and are forgotten on reload. Note: map tiles around it are loaded from EOX and AWS servers, so they can tell which area you are viewing.',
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
 * Ngửa lên trời: đóng menu của thiên thể; đang tua nhanh thì về tốc độ thật, nhìn xuống lại thì trả
 * lại, trừ khi người dùng đã tự đổi tốc độ. Trả về hàm huỷ theo dõi.
 */
export function watchSky(): () => void {
  let saved: number | null = null
  return useSkyStore.subscribe((s, prev) => {
    if (s.active === prev.active) return
    const { settings, updateSettings } = useAppStore.getState()
    if (s.active) {
      useSelectionStore.getState().closeContextMenu()
      if (Math.abs(settings.timeScale) <= MAX_SKY_RATE) return
      saved = settings.timeScale
      updateSettings({ timeScale: 1 })
    } else if (saved !== null) {
      if (settings.timeScale === 1) updateSettings({ timeScale: saved })
      saved = null
    }
  })
}
