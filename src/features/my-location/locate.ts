import { getCameraRig } from '@/engine/camera'
import { EARTH_KM } from '@/features/earth-surface'
import { t } from '@/i18n'
import { locateOnce, type GeoFailure, type GeoFix } from '@/services/geolocation'
import { useAppStore } from '@/stores/useAppStore'
import { useLocationStore } from '@/stores/useLocationStore'
import { useUiStore } from '@/stores/useUiStore'

const FLIGHT_SECONDS = 3
const TOAST_KEY = 'my-location'

/** Khoảng cách nhìn (km): vừa thấy khu vực, rộng hơn khi vị trí chỉ là ước lượng. */
export function viewRangeKm(accuracyM: number): number {
  return Math.min(400, Math.max(12, (accuracyM / 1000) * 3))
}

function failureMessage(reason: GeoFailure): string {
  switch (reason) {
    case 'denied':
      return t(
        'Chưa được phép dùng vị trí. Muốn dùng, hãy cho phép trong cài đặt trang của trình duyệt.',
        'Location access was not allowed. To use it, allow location in your browser’s site settings.',
      )
    case 'timeout':
      return t(
        'Chưa lấy được vị trí (quá thời gian chờ). Bạn thử lại sau nhé.',
        'Could not get your location in time. Please try again later.',
      )
    case 'unsupported':
      return t(
        'Trình duyệt này không hỗ trợ định vị.',
        'This browser does not support geolocation.',
      )
    case 'unavailable':
      return t(
        'Thiết bị chưa xác định được vị trí. Bạn thử lại sau nhé.',
        'Your device could not determine its location. Please try again later.',
      )
  }
}

function flyTo(fix: GeoFix) {
  // Xuống mặt đất cần lớp chi tiết; người dùng đã được báo trong hộp giải thích.
  if (!useAppStore.getState().settings.earthDetail) {
    useAppStore.getState().updateSettings({ earthDetail: true })
  }
  const seconds = useAppStore.getState().settings.reducedMotion ? 0 : FLIGHT_SECONDS
  // Lớp chi tiết vừa bật có hiệu lực từ frame kế tiếp.
  requestAnimationFrame(() =>
    getCameraRig()?.setView(
      {
        scale: 'system',
        anchor: 'earth',
        position: [0, 0, 0.05],
        target: [0, 0, 0],
        surface: {
          lat: fix.lat,
          lon: fix.lon,
          range: viewRangeKm(fix.accuracyM) / EARTH_KM,
          heading: 0,
          tilt: 35,
        },
      },
      seconds,
    ),
  )
}

async function locate(onFix: (fix: GeoFix) => void = flyTo) {
  const store = useLocationStore.getState()
  if (store.locating) return
  const { notify, dismissToastKey } = useUiStore.getState()
  store.setLocating(true)
  notify(t('Đang tìm vị trí…', 'Finding your location…'), TOAST_KEY)
  const result = await locateOnce()
  if (!result.ok) {
    useLocationStore.getState().setLocating(false)
    notify(failureMessage(result.reason), TOAST_KEY)
    return
  }
  dismissToastKey(TOAST_KEY)
  useLocationStore.getState().setLocation(result.fix)
  onFix(result.fix)
}

/**
 * Nút "Vị trí của tôi". Lần đầu mỗi phiên luôn giải thích trước; chỉ khi người dùng bấm Tiếp tục mới
 * gọi Geolocation API (lúc đó trình duyệt mới hỏi quyền).
 */
export function requestMyLocation() {
  if (useLocationStore.getState().location) {
    void locate()
    return
  }
  requestLocationFor({
    title: t('Bay tới vị trí của bạn?', 'Fly to your location?'),
    message: t(
      'Trình duyệt sẽ hỏi quyền dùng vị trí. COSMOS chỉ dùng để bay tới và đánh dấu trên Trái Đất: toạ độ nằm trong tab này, không được lưu và không gửi đi; tải lại trang là quên. Lưu ý: ảnh bản đồ quanh đó tải từ máy chủ của EOX và AWS, nên họ biết khu vực bạn đang xem.',
      'Your browser will ask for permission. COSMOS only uses your location to fly there and mark it on Earth: the coordinates stay in this tab, are never saved or sent, and are forgotten on reload. Note: map tiles around it are loaded from EOX and AWS servers, so they can tell which area you are viewing.',
    ),
    onFix: flyTo,
  })
}

/** Giải thích rồi mới hỏi vị trí; có vị trí thì gọi `onFix`. */
export function requestLocationFor(request: {
  title: string
  message: string
  onFix: (fix: GeoFix) => void
}) {
  useUiStore.getState().askConfirm({
    title: request.title,
    message: request.message,
    confirmLabel: t('Tiếp tục', 'Continue'),
    tone: 'neutral',
    onConfirm: () => void locate(request.onFix),
  })
}
