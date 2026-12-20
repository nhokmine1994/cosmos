import { EarthAttribution } from '@/components/overlays/EarthAttribution'
import { EarthSurfaceHud } from '@/components/overlays/EarthSurfaceHud'
import { MyLocationPin } from '@/components/overlays/MyLocationPin'
import { getCameraRig } from '@/engine/camera'
import { registerLocationPin } from '@/features/solar-system'
import { useCoarsePointer, useLayout } from '@/hooks/useLayout'
import { formatNumber, t } from '@/i18n'
import { useLocationStore } from '@/stores/useLocationStore'
import { useSkyStore } from '@/stores/useSkyStore'
import { useSurfaceStore } from '@/stores/useSurfaceStore'
import { coordinatesText } from './coordinatesText'

/** Góc nghiêng của nút "Nghiêng 3D" (độ; camera tự giảm khi còn ở cao). */
const TILT_3D = 65
/** Nghiêng từ mức này, thấp hơn độ cao này (km): đã thấy chân trời, nhắc là ngửa lên được. */
const HINT_TILT = 55
const HINT_ALTITUDE_KM = 100

function altitudeText(km: number): string {
  const maximumFractionDigits = km < 10 ? 2 : km < 100 ? 1 : 0
  return `${t('Cao', 'Alt.')} ${formatNumber(km, { maximumFractionDigits })} km`
}

function Hud() {
  const s = useSurfaceStore()
  const tilted = s.tilt > 8
  return (
    <EarthSurfaceHud
      altitude={altitudeText(s.altitudeKm)}
      coordinates={coordinatesText(s.lat, s.lon)}
      heading={s.heading}
      tilted={tilted}
      onToggleTilt={() => getCameraRig()?.setSurfaceTilt(tilted ? 0 : TILT_3D)}
      onNorth={() => getCameraRig()?.resetSurfaceNorth()}
      status={
        s.offline
          ? t('Chưa tải được ảnh chi tiết, dùng ảnh có sẵn', 'Detail unavailable, using base image')
          : s.loading
            ? t('Đang tải chi tiết…', 'Loading detail…')
            : null
      }
    />
  )
}

/** Nhắc cách ngửa lên trời khi đã thấy chân trời, tới khi người dùng làm được một lần. */
function SkyHint() {
  const show = useSurfaceStore((s) => s.tilt > HINT_TILT && s.altitudeKm < HINT_ALTITUDE_KM)
  const visited = useSkyStore((s) => s.visited)
  const coarse = useCoarsePointer()
  if (!show || visited) return null
  return (
    <p className="cosmos-rise max-w-full rounded-lg bg-black/70 px-3 py-1.5 text-center text-xs text-white/85">
      {coarse
        ? t(
            'Vuốt hai ngón lên, hoặc kéo bầu trời xuống, để ngửa lên ngắm trời',
            'Swipe up with two fingers, or pull the sky down, to look up',
          )
        : t(
            'Kéo chuột phải lên, hoặc kéo bầu trời xuống, để ngửa lên ngắm trời',
            'Right-drag up, or pull the sky down, to look up',
          )}
    </p>
  )
}

/**
 * Giao diện gần Trái Đất: thanh góc nhìn mặt đất, dấu vị trí của tôi, dòng ghi nguồn.
 * `showHud` = false (ẩn giao diện, cinematic, bảng đang mở trên điện thoại): chỉ còn ghi nguồn.
 */
export function AppEarthSurface({ showHud, showPin }: { showHud: boolean; showPin: boolean }) {
  const grounded = useSurfaceStore((s) => s.grounded)
  const showsImagery = useSurfaceStore((s) => s.showsImagery)
  const location = useLocationStore((s) => s.location)
  const marked = useLocationStore((s) => s.marked)
  const clearMark = useLocationStore((s) => s.clearMark)
  const phone = useLayout() !== 'desktop'
  const hud = showHud && grounded
  return (
    <>
      {showPin && marked && location && (
        <MyLocationPin
          accuracyM={location.accuracyM}
          register={registerLocationPin}
          onClear={clearMark}
        />
      )}
      {(hud || (phone && showsImagery)) && (
        <div className="phone-p:bottom-[calc(var(--ui-bottom)+9rem)] phone-l:bottom-16 pointer-events-none fixed inset-x-2 bottom-28 z-20 flex flex-col items-center gap-1 max-xl:bottom-32">
          {phone && showsImagery && <EarthAttribution className="max-w-md text-center" />}
          {hud && <SkyHint />}
          {hud && <Hud />}
        </div>
      )}
      {!phone && showsImagery && (
        <EarthAttribution className="fixed right-2 bottom-0.5 left-2 z-20 mx-auto text-center" />
      )}
    </>
  )
}
