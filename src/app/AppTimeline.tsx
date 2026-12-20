import { useEffect, useState } from 'react'
import { TimelineBar } from '@/components/timeline/TimelineBar'
import { useLayout } from '@/hooks/useLayout'
import { RATE_PRESETS, SIM_RANGE, simClock, stepRate } from '@/engine/time'
import { useAppStore } from '@/stores/useAppStore'
import { useSimStore } from '@/stores/useSimStore'
import { useSkyStore } from '@/stores/useSkyStore'
import { rateLabel } from './rateLabel'
import { locale, t } from '@/i18n'

/** Chu kỳ cập nhật chữ ngày giờ (ms). */
const DISPLAY_REFRESH_MS = 200

/** Định dạng ngày/giờ theo ngôn ngữ (tạo lại khi đổi ngôn ngữ). */
const formatters = new Map<string, { date: Intl.DateTimeFormat; time: Intl.DateTimeFormat }>()
function fmt() {
  const loc = locale()
  let f = formatters.get(loc)
  if (!f) {
    f = {
      date: new Intl.DateTimeFormat(loc, {
        timeZone: 'UTC',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
      time: new Intl.DateTimeFormat(loc, { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' }),
    }
    formatters.set(loc, f)
  }
  return f
}
const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** Đọc thời gian mô phỏng định kỳ (không re-render mỗi frame). */
function useSimTime() {
  const [ms, setMs] = useState(simClock.ms)
  useEffect(() => {
    const tick = () => setMs(simClock.ms)
    const id = setInterval(tick, DISPLAY_REFRESH_MS)
    // Nhảy thời gian: cập nhật ngay, không đợi lượt đọc kế tiếp.
    const unsubscribe = useSimStore.subscribe(tick)
    return () => {
      clearInterval(id)
      unsubscribe()
    }
  }, [])
  return ms
}

/** Ghép thanh thời gian với đồng hồ mô phỏng và cài đặt. */
export function AppTimeline() {
  const compact = useLayout() !== 'desktop'
  const sky = useSkyStore((s) => s.active)
  const ms = useSimTime()
  const playing = useSimStore((s) => s.playing)
  const togglePlaying = useSimStore((s) => s.togglePlaying)
  const setPlaying = useSimStore((s) => s.setPlaying)
  const jumpTo = useSimStore((s) => s.jumpTo)
  const rate = useAppStore((s) => s.settings.timeScale)
  const sizeScale = useAppStore((s) => s.settings.sizeScale)
  const update = useAppStore((s) => s.updateSettings)
  const setRate = (timeScale: number) => {
    update({ timeScale })
    setPlaying(true)
  }
  const preset = (id: string, label: string, value: number) => ({
    id,
    label,
    active: Math.abs(rate - value) < value * 1e-6,
    onSelect: () => setRate(value),
  })

  return (
    <TimelineBar
      compact={compact}
      dateText={`${fmt().date.format(ms)} · ${fmt().time.format(ms)} UTC`}
      dateValue={isoDate(ms)}
      minDate={isoDate(SIM_RANGE.min)}
      maxDate={isoDate(SIM_RANGE.max)}
      playing={playing}
      rateLabel={playing ? rateLabel(rate) : `${t('Tạm dừng', 'Paused')} · ${rateLabel(rate)}`}
      presets={[
        preset('realtime', t('Mặc định', 'Default'), RATE_PRESETS.realtime),
        // Ngắm trời: nhanh hơn 1 giờ/s thì ngày đêm chỉ còn là nhấp nháy.
        ...(sky
          ? [
              preset('minute', t('1 phút/s', '1 min/s'), RATE_PRESETS.minutePerSecond),
              preset('hour', t('1 giờ/s', '1 hour/s'), RATE_PRESETS.hourPerSecond),
            ]
          : [
              preset('day', t('1 ngày/s', '1 day/s'), RATE_PRESETS.dayPerSecond),
              preset('month', t('1 tháng/s', '1 month/s'), RATE_PRESETS.monthPerSecond),
              preset('year', t('1 năm/s', '1 year/s'), RATE_PRESETS.yearPerSecond),
            ]),
      ]}
      sizeLabel={
        sky
          ? t('Phóng to Mặt Trời, Mặt Trăng', 'Enlarge Sun and Moon')
          : t('Phóng to hành tinh', 'Enlarge planets')
      }
      canSlower={stepRate(rate, -1) !== null}
      canFaster={stepRate(rate, 1) !== null}
      sizeExaggerated={sizeScale === 'exaggerated'}
      onTogglePlay={togglePlaying}
      onSlower={() => {
        const r = stepRate(rate, -1)
        if (r !== null) setRate(r)
      }}
      onFaster={() => {
        const r = stepRate(rate, 1)
        if (r !== null) setRate(r)
      }}
      onJump={(date) => {
        // Giữ giờ trong ngày hiện tại, chỉ đổi ngày.
        const time = ms - Date.parse(isoDate(ms))
        jumpTo(Date.parse(date) + time)
      }}
      onReset={() => {
        jumpTo(Date.now())
        setRate(RATE_PRESETS.realtime)
      }}
      onSizeExaggeratedChange={(on) => update({ sizeScale: on ? 'exaggerated' : 'true' })}
    />
  )
}
