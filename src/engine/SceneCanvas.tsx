import { Canvas } from '@react-three/fiber'
import type { ReactNode } from 'react'
import { DevPerf } from './DevPerf'
import { exposeDevHandle } from './devHandle'

interface SceneCanvasProps {
  children?: ReactNode
}

/** Canvas WebGL gốc, phủ toàn màn hình, nền đen. */
export function SceneCanvas({ children }: SceneCanvasProps) {
  return (
    <Canvas
      className="fixed! inset-0"
      dpr={[1, 2]}
      // Log depth: dải từ 0.01 tới 1e6 đơn vị (1 m tới 10 triệu ly ở thang 100 ly/đv) không z-fighting.
      camera={{ position: [0, 420, 640], fov: 60, near: 0.01, far: 1e6 }}
      gl={{ antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: true }}
      onCreated={(state) => {
        state.gl.setClearColor('#000000', 1)
        exposeDevHandle(state)
      }}
    >
      <color attach="background" args={['#000000']} />
      <DevPerf />
      {children}
    </Canvas>
  )
}
