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
      camera={{ position: [0, 420, 640], fov: 60, near: 0.1, far: 1e6 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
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
