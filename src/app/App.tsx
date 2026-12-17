import { CameraRig } from '@/engine/camera'
import { AdaptiveQuality, QUALITY_PRESETS, useRenderQuality } from '@/engine/quality'
import { RenderPipeline } from '@/engine/rendering'
import { SimClockDriver } from '@/engine/time'
import { SceneCanvas } from '@/engine/SceneCanvas'
import { useMemo } from 'react'
import { DEFAULT_GALAXY, Galaxy, STAR_COUNT_BY_QUALITY } from '@/features/galaxy'
import { SUN_POSITION } from '@/features/objects'
import { SolarSystem } from '@/features/solar-system'
import { CreatedStarGlows } from '@/features/creation'
import { useAppStore } from '@/stores/useAppStore'
import { SceneOverlays } from './SceneOverlays'
import { UiLayer } from './UiLayer'

/** Không cho camera bay xa quá ~4 lần bán kính thiên hà. */
const MAX_CAMERA_DISTANCE = DEFAULT_GALAXY.radius * 4

const GALAXY_BOUNDS = {
  radius: DEFAULT_GALAXY.radius,
  halfThickness: DEFAULT_GALAXY.diskThickness * 1.5,
}

export default function App() {
  const quality = useAppStore((s) => s.settings.quality)
  const adaptiveQuality = useAppStore((s) => s.settings.adaptiveQuality)
  const showStars = useAppStore((s) => s.settings.layers.stars)
  const showNebulae = useAppStore((s) => s.settings.layers.nebulae)
  const effects = useAppStore((s) => s.settings.effects)
  // Số sao theo mức chất lượng (mức thấp nhất vẫn ≥ 200k).
  const galaxy = useMemo(
    () => ({ ...DEFAULT_GALAXY, starCount: STAR_COUNT_BY_QUALITY[quality] }),
    [quality],
  )
  const preset = QUALITY_PRESETS[quality]
  // Chất lượng thích ứng ở bậc "reduced" (GPU quá tải kéo dài) thì bỏ bloom trước.
  const reduced = useRenderQuality((s) => s.step.detail === 'reduced')
  const bloom = useMemo(() => {
    if (reduced || !preset.bloom || !effects.bloom || effects.bloomIntensity <= 0) return null
    return { ...preset.bloom, intensity: preset.bloom.intensity * effects.bloomIntensity }
  }, [reduced, preset.bloom, effects.bloom, effects.bloomIntensity])

  return (
    <>
      <SceneCanvas>
        <SimClockDriver />
        <SolarSystem />
        <Galaxy
          config={galaxy}
          showStars={showStars}
          showNebulae={showNebulae}
          showStarGlow={effects.starGlow}
          showCosmicDust={effects.cosmicDust}
        />
        <CreatedStarGlows />
        <SceneOverlays />
        <CameraRig
          bounds={GALAXY_BOUNDS}
          maxDistance={MAX_CAMERA_DISTANCE}
          systemOrigin={SUN_POSITION}
        />
        <RenderPipeline bloom={bloom} />
        <AdaptiveQuality enabled={adaptiveQuality} baseScale={preset.resolutionScale} />
      </SceneCanvas>
      <UiLayer />
    </>
  )
}
