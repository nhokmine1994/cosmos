import { useFrame } from '@react-three/fiber'
import { useAppStore } from '@/stores/useAppStore'
import { useSimStore } from '@/stores/useSimStore'
import { useUiStore } from '@/stores/useUiStore'
import { SIM_RANGE, simClock } from './simClock'
import { t } from '@/i18n'

/** dt tối đa mỗi frame (s): tab treo rồi chạy lại không làm thời gian nhảy vọt. */
const MAX_DT = 0.25

/**
 * Cho thời gian mô phỏng chạy mỗi frame (ưu tiên −1: trước camera và cảnh dùng nó).
 * Chạm biên dữ liệu (1800 / 2050) thì dừng và báo nhẹ.
 */
export function SimClockDriver() {
  useFrame((_, delta) => {
    const sim = useSimStore.getState()
    if (!sim.playing) return
    const rate = useAppStore.getState().settings.timeScale
    const next = simClock.ms + Math.min(delta, MAX_DT) * rate * 1000
    if (next > SIM_RANGE.max || next < SIM_RANGE.min) {
      simClock.ms = Math.min(SIM_RANGE.max, Math.max(SIM_RANGE.min, next))
      sim.setPlaying(false)
      useUiStore
        .getState()
        .notify(
          t(
            'Đã tới giới hạn dữ liệu quỹ đạo (1800–2050). Thời gian dừng lại.',
            'Reached the limit of the orbital data (1800–2050). Time has stopped.',
          ),
          'sim-range',
        )
      return
    }
    simClock.ms = next
  }, -1)
  return null
}
