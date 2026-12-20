import { useEffect, useMemo, useState } from 'react'
import { ObjectLabels } from '@/components/overlays/ObjectLabels'
import { SkyHud } from '@/components/overlays/SkyHud'
import { simClock } from '@/engine/time'
import { directionNames, skyLabelItems, skyLabels } from '@/features/sky-view'
import { useCoarsePointer } from '@/hooks/useLayout'
import { formatNumber, locale, t } from '@/i18n'
import { useSkyStore, type SkyPlace, type SkyReadout } from '@/stores/useSkyStore'
import { coordinatesText } from './coordinatesText'
import { closeSky, isMyPlace, jumpToNight, standAtMyLocation } from './sky'

const CLOCK_REFRESH_MS = 250
const HOUR_MS = 3_600_000

/** Độ lệch giờ so với UTC tại chỗ đứng: múi giờ của máy nếu là chỗ mình, còn lại ước theo kinh độ. */
function offsetHours(place: SkyPlace, ms: number): number {
  if (isMyPlace(place)) return -new Date(ms).getTimezoneOffset() / 60
  return Math.round(place.lon / 15)
}

function localTime(place: SkyPlace, ms: number): string {
  const shifted = ms + offsetHours(place, ms) * HOUR_MS
  return new Intl.DateTimeFormat(locale(), {
    timeZone: 'UTC',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(shifted)
}

function placeName(place: SkyPlace): string {
  if (isMyPlace(place)) return t('Vị trí của bạn', 'Your location')
  return coordinatesText(place.lat, place.lon, 2)
}

function moonText(r: SkyReadout): string {
  const lit = formatNumber(r.moonFraction * 100, { maximumFractionDigits: 0 })
  const phase =
    r.moonFraction > 0.98
      ? t('trăng tròn', 'full')
      : r.moonFraction < 0.02
        ? t('trăng non', 'new')
        : r.moonWaxing
          ? t(`đang tròn dần, sáng ${lit}%`, `waxing, ${lit}% lit`)
          : t(`đang khuyết dần, sáng ${lit}%`, `waning, ${lit}% lit`)
  const where =
    r.moonAlt > 0
      ? t(`ở hướng ${directionOf(r.moonAz)}`, `in the ${directionOf(r.moonAz)}`)
      : t('chưa mọc / đã lặn', 'below the horizon')
  return `${t('Mặt Trăng', 'Moon')}: ${phase}, ${where}`
}

const directionOf = (az: number) => directionNames()[Math.round(az / 45) % 8]

function useClock(): number {
  const [ms, setMs] = useState(simClock.ms)
  useEffect(() => {
    const id = setInterval(() => setMs(simClock.ms), CLOCK_REFRESH_MS)
    return () => clearInterval(id)
  }, [])
  return ms
}

function Hud() {
  const place = useSkyStore((s) => s.place)
  const r = useSkyStore((s) => s.readout)
  const coarse = useCoarsePointer()
  const ms = useClock()
  const night = r !== null && r.sunAlt < -6
  return (
    <SkyHud
      place={placeName(place)}
      time={t(`${localTime(place, ms)} giờ địa phương`, `${localTime(place, ms)} local time`)}
      facing={
        r &&
        t(
          `Nhìn hướng ${directionOf(r.az)}, cao ${Math.round(r.alt)}°`,
          `Facing ${directionOf(r.az)}, ${Math.round(r.alt)}° up`,
        )
      }
      moon={r && moonText(r)}
      help={
        coarse
          ? t(
              'Kéo: nhìn quanh · Chụm: phóng to · Kéo trời lên: về mặt đất',
              'Drag: look around · Pinch: zoom · Drag the sky up: back to the ground',
            )
          : t(
              'Kéo: nhìn quanh · Lăn: phóng to · Kéo trời lên hoặc ESC: về mặt đất',
              'Drag: look around · Wheel: zoom · Drag the sky up or ESC: back to the ground',
            )
      }
      night={night}
      atMyLocation={isMyPlace(place)}
      onJump={() => jumpToNight(!night)}
      onMyLocation={standAtMyLocation}
      onGround={closeSky}
    />
  )
}

/** Giao diện khi ngửa lên trời: nhãn trên trời (luôn gắn) và thanh thông tin. */
export function AppSky({ showHud }: { showHud: boolean }) {
  const items = useMemo(() => skyLabelItems(), [])
  return (
    <>
      <ObjectLabels items={items} register={skyLabels.register} />
      {showHud && <Hud />}
    </>
  )
}
