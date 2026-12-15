import { AdditiveBlending, ShaderMaterial } from 'three'
import fragmentShader from '../shaders/background.frag.glsl?raw'
import vertexShader from '../shaders/background.vert.glsl?raw'

export function createBackgroundMaterial(brightness: number): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uPixelRatio: { value: 1 },
      uBrightness: { value: brightness },
    },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
}
