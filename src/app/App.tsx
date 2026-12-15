import { OrbitControls } from '@react-three/drei'
import { SceneCanvas } from '@/engine/SceneCanvas'
import { Galaxy } from '@/features/galaxy'

export default function App() {
  return (
    <SceneCanvas>
      <Galaxy />
      {/* Tạm thời để xem thử — sẽ thay bằng camera riêng ở đầu việc 8. */}
      <OrbitControls />
    </SceneCanvas>
  )
}
