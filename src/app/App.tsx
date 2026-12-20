import './languageSync'
import { CameraRig } from '@/engine/camera'
import { AdaptiveQuality, QUALITY_PRESETS, useRenderQuality } from '@/engine/quality'
import { ScenePhotoSource } from '@/engine/capture'
import { RenderPipeline } from '@/engine/rendering'
import { SimClockDriver } from '@/engine/time'
import { SceneCanvas } from '@/engine/SceneCanvas'
import { useMemo } from 'react'
import { DEFAULT_GALAXY, Galaxy, STAR_COUNT_BY_QUALITY } from '@/features/galaxy'
import { SUN_POSITION } from '@/features/objects'
import { SolarSystem } from '@/features/solar-system'
import { CreatedStarGlows } from '@/features/creation'
import { ExoStarGlows } from '@/features/exoplanets'
import { NearbyStars } from '@/features/nearby-stars'
import { SkyScene } from '@/features/sky-view'
import { useAppStore } from '@/stores/useAppStore'
import { useSkyStore } from '@/stores/useSkyStore'
import { SceneOverlays } from './SceneOverlays'
import { UiLayer } from './UiLayer'
import { useUiStore } from '@/stores/useUiStore'

/** Không cho camera bay xa quá ~4 lần bán kính thiên hà. */
const MAX_CAMERA_DISTANCE = DEFAULT_GALAXY.radius * 4

const GALAXY_BOUNDS = {
  radius: DEFAULT_GALAXY.radius,
  halfThickness: DEFAULT_GALAXY.diskThickness * 1.5,
}

export default function App() {
  const quality = useAppStore((s) => s.settings.quality)
  // Hộp cát hoặc video hướng dẫn che cảnh 3D: ngừng vẽ để nhường GPU.
  const covered = useUiStore((s) => s.openPanel === 'sandbox' || s.guideVideoOpen)
  const adaptiveQuality = useAppStore((s) => s.settings.adaptiveQuality)
  const showStars = useAppStore((s) => s.settings.layers.stars)
  const showNebulae = useAppStore((s) => s.settings.layers.nebulae)
  const effects = useAppStore((s) => s.settings.effects)
  // Nhìn từ mặt đất có sao và dải Ngân Hà đo thật che hẳn phía sau: khỏi vẽ mô hình thiên hà.
  const sky = useSkyStore((s) => s.covered)
  // Số sao theo mức chất lượng (mức thấp nhất vẫn ≥ 200k).
  const galaxy = useMemo(
    () => ({ ...DEFAULT_GALAXY, starCount: STAR_COUNT_BY_QUALITY[quality] }),
    [quality],
  )
  const preset = QUALITY_PRESETS[quality]
  // Chất lượng thích ứng hạ bậc khi GPU quá tải: giảm mức mip bloom (bậc 2), tắt hẳn ở bậc reduced.
  const step = useRenderQuality((s) => s.step)
  const bloom = useMemo(() => {
    if (
      step.bloomMaxLevels <= 0 ||
      !preset.bloom ||
      !effects.bloom ||
      effects.bloomIntensity <= 0
    ) {
      return null
    }
    return {
      ...preset.bloom,
      levels: Math.min(preset.bloom.levels, step.bloomMaxLevels),
      intensity: preset.bloom.intensity * effects.bloomIntensity,
    }
  }, [step.bloomMaxLevels, preset.bloom, effects.bloom, effects.bloomIntensity])

  return (
    <>
      <SceneCanvas paused={covered}>
        <SimClockDriver />
        <SolarSystem />
        <SkyScene />
        <group visible={!sky}>
          <Galaxy
            config={galaxy}
            showStars={showStars}
            showNebulae={showNebulae}
            showStarGlow={effects.starGlow}
            showCosmicDust={effects.cosmicDust}
            lowResScale={step.lowResScale}
          />
          <CreatedStarGlows />
          <NearbyStars />
          <ExoStarGlows />
        </group>
        <SceneOverlays />
        <CameraRig
          bounds={GALAXY_BOUNDS}
          maxDistance={MAX_CAMERA_DISTANCE}
          systemOrigin={SUN_POSITION}
        />
        <RenderPipeline bloom={bloom} />
        <ScenePhotoSource />
        <AdaptiveQuality enabled={adaptiveQuality} baseScale={preset.resolutionScale} />
      </SceneCanvas>
      <UiLayer />
    </>
  )
}
