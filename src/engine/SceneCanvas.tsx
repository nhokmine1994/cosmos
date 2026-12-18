import { Canvas } from '@react-three/fiber'
import type { ReactNode } from 'react'
import { ResponsiveFov } from './camera/ResponsiveFov'
import { DevPerf } from './DevPerf'
import { exposeDevHandle } from './devHandle'
import { DPR_RANGE } from './renderConfig'

interface SceneCanvasProps {
  children?: ReactNode
  /** Tạm dừng vẽ (vd. khi Sandbox phủ toàn màn hình) — GPU/CPU nhường cho bảng khác. */
  paused?: boolean
}

/** Canvas WebGL gốc, phủ toàn màn hình, nền đen. */
export function SceneCanvas({ children, paused = false }: SceneCanvasProps) {
  return (
    <Canvas
      className="fixed! inset-0"
      dpr={DPR_RANGE}
      frameloop={paused ? 'never' : 'always'}
      // Log depth: dải từ 0.01 tới 1e6 đơn vị (1 m tới 10 triệu ly ở thang 100 ly/đv) không z-fighting.
      camera={{ position: [0, 420, 640], fov: 60, near: 0.01, far: 1e6 }}
      // Không MSAA: cảnh chỉ gồm điểm và sprite mềm (MSAA gần như không làm đẹp hơn) mà blending
      // cộng sáng ở 4 mẫu/pixel tốn băng thông — điểm nghẽn chính của GPU tích hợp.
      gl={{ antialias: false, powerPreference: 'high-performance', logarithmicDepthBuffer: true }}
      onCreated={(state) => {
        state.gl.setClearColor('#000000', 1)
        exposeDevHandle(state)
      }}
    >
      <color attach="background" args={['#000000']} />
      <ResponsiveFov />
      <DevPerf />
      {children}
    </Canvas>
  )
}
