import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { useUiStore } from '@/stores/useUiStore'
import { photoFrame } from '../capture/photoFrame'
import { DPR_RANGE } from '../renderConfig'
import { AdaptiveQualityController } from './AdaptiveQualityController'
import { measureFrameCost } from './measureFrameCost'
import { QUALITY_STEPS } from './qualitySteps'
import { useRenderQuality } from './renderQualityStore'
import { t } from '@/i18n'

const ADAPTIVE_TOAST_KEY = 'adaptive-quality'

interface AdaptiveQualityProps {
  enabled: boolean
  /** Độ phân giải của bộ cài đặt người dùng chọn; bậc thích ứng nhân thêm vào. */
  baseScale: number
}

function baseDpr() {
  const [min, max] = DPR_RANGE
  return Math.min(Math.max(window.devicePixelRatio || 1, min), max)
}

/** Nối controller vào vòng render: đo khoảng frame, đổi DPR và báo bậc cho cảnh qua store. */
export function AdaptiveQuality({ enabled, baseScale }: AdaptiveQualityProps) {
  const setDpr = useThree((s) => s.setDpr)
  const controller = useMemo(() => new AdaptiveQualityController(), [])
  const setLevel = useRenderQuality((s) => s.setLevel)
  const setStats = useRenderQuality((s) => s.setStats)
  const override = useRenderQuality((s) => s.override)
  const automatic = enabled && override === null
  const notifiedReduced = useRef(false)

  const apply = useMemo(
    () =>
      (level: number, notifyUser = false) => {
        const step = QUALITY_STEPS[level]
        setDpr(baseDpr() * baseScale * step.resolutionScale)
        setLevel(level)
        if (!notifyUser) return
        if (step.detail === 'reduced' && !notifiedReduced.current) {
          notifiedReduced.current = true
          useUiStore
            .getState()
            .notify(
              t(
                'GPU đang tải cao — đã tự giảm chi tiết để giữ 60 FPS.',
                'The GPU is under heavy load — detail was reduced to hold 60 FPS.',
              ),
              ADAPTIVE_TOAST_KEY,
            )
        } else if (level === 0 && notifiedReduced.current) {
          notifiedReduced.current = false
          useUiStore.getState().dismissToastKey(ADAPTIVE_TOAST_KEY)
        }
      },
    [setDpr, setLevel, baseScale],
  )

  useEffect(() => {
    if (automatic) {
      // Tiếp tục từ bậc của controller (sau khi bỏ ép bậc, DPR phải khớp lại).
      apply(controller.level)
      return
    }
    controller.reset()
    notifiedReduced.current = false
    useUiStore.getState().dismissToastKey(ADAPTIVE_TOAST_KEY)
    apply(override ?? 0)
  }, [automatic, override, controller, apply])

  useFrame((state, dt) => {
    if (!automatic || document.hidden || photoFrame.active) return
    if (controller.update(dt, () => measureFrameCost(state))) apply(controller.level, true)
    if (controller.takeFreshStats()) setStats(controller.lastFps, controller.lastCostMs)
  })

  return null
}
