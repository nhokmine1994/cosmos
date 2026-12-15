import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { DPR_RANGE } from '../renderConfig'
import { AdaptiveQualityController } from './AdaptiveQualityController'
import { measureFrameCost } from './measureFrameCost'
import { QUALITY_STEPS } from './qualitySteps'
import { useRenderQuality } from './renderQualityStore'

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

  const apply = useMemo(
    () => (level: number) => {
      setDpr(baseDpr() * baseScale * QUALITY_STEPS[level].resolutionScale)
      setLevel(level)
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
    apply(override ?? 0)
  }, [automatic, override, controller, apply])

  useFrame((state, dt) => {
    if (!automatic || document.hidden) return
    if (controller.update(dt, () => measureFrameCost(state))) apply(controller.level)
    if (controller.takeFreshStats()) setStats(controller.lastFps, controller.lastCostMs)
  })

  return null
}
