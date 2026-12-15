import { CameraModeHud } from '@/components/hud/CameraModeHud'
import { CameraRig } from '@/engine/camera'
import { SceneCanvas } from '@/engine/SceneCanvas'
import { DEFAULT_GALAXY, Galaxy } from '@/features/galaxy'

/** Không cho camera bay xa quá ~4 lần bán kính thiên hà. */
const MAX_CAMERA_DISTANCE = DEFAULT_GALAXY.radius * 4

const GALAXY_BOUNDS = {
  radius: DEFAULT_GALAXY.radius,
  halfThickness: DEFAULT_GALAXY.diskThickness * 1.5,
}

export default function App() {
  return (
    <>
      <SceneCanvas>
        <Galaxy config={DEFAULT_GALAXY} />
        <CameraRig bounds={GALAXY_BOUNDS} maxDistance={MAX_CAMERA_DISTANCE} />
      </SceneCanvas>
      <CameraModeHud />
    </>
  )
}
