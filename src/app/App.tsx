import { CameraRig } from '@/engine/camera'
import { SceneCanvas } from '@/engine/SceneCanvas'
import { DEFAULT_GALAXY, Galaxy } from '@/features/galaxy'

const GALAXY_BOUNDS = {
  radius: DEFAULT_GALAXY.radius,
  halfThickness: DEFAULT_GALAXY.diskThickness * 1.5,
}

export default function App() {
  return (
    <SceneCanvas>
      <Galaxy config={DEFAULT_GALAXY} />
      <CameraRig bounds={GALAXY_BOUNDS} />
    </SceneCanvas>
  )
}
