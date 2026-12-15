import { CameraModeHud } from '@/components/hud/CameraModeHud'
import { CameraRig } from '@/engine/camera'
import { AdaptiveQuality } from '@/engine/quality'
import { SceneCanvas } from '@/engine/SceneCanvas'
import { useMemo } from 'react'
import { DEFAULT_GALAXY, Galaxy, STAR_COUNT_BY_QUALITY } from '@/features/galaxy'
import { useAppStore } from '@/stores/useAppStore'

/** Không cho camera bay xa quá ~4 lần bán kính thiên hà. */
const MAX_CAMERA_DISTANCE = DEFAULT_GALAXY.radius * 4

const GALAXY_BOUNDS = {
  radius: DEFAULT_GALAXY.radius,
  halfThickness: DEFAULT_GALAXY.diskThickness * 1.5,
}

export default function App() {
  const quality = useAppStore((s) => s.settings.quality)
  const adaptiveQuality = useAppStore((s) => s.settings.adaptiveQuality)
  // Số sao theo mức chất lượng (mức thấp nhất vẫn ≥ 200k).
  const galaxy = useMemo(
    () => ({ ...DEFAULT_GALAXY, starCount: STAR_COUNT_BY_QUALITY[quality] }),
    [quality],
  )

  return (
    <>
      <SceneCanvas>
        <Galaxy config={galaxy} />
        <CameraRig bounds={GALAXY_BOUNDS} maxDistance={MAX_CAMERA_DISTANCE} />
        <AdaptiveQuality enabled={adaptiveQuality} />
      </SceneCanvas>
      <CameraModeHud />
    </>
  )
}
