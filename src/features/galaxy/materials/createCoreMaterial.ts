import { AdditiveBlending, BackSide, Color, ShaderMaterial, Vector2, Vector3 } from 'three'
import fragmentShader from '../shaders/core.frag.glsl?raw'
import vertexShader from '../shaders/core.vert.glsl?raw'
import { logDepthUniforms } from './shaderChunks'

export interface CoreMaterialOptions {
  flatten: number
  sigmaInner: number
  sigmaOuter: number
  weightInner: number
  weightOuter: number
}

/**
 * Vẽ mặt trong (BackSide) của khối cầu bao lõi: mỗi pixel tương ứng một tia nhìn,
 * vẫn đúng khi camera ở bên trong khối cầu.
 */
export function createCoreMaterial(o: CoreMaterialOptions): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      ...logDepthUniforms(),
      uCameraLocal: { value: new Vector3() },
      uFlatten: { value: o.flatten },
      uSigma: { value: new Vector2(o.sigmaInner, o.sigmaOuter) },
      uWeight: { value: new Vector2(o.weightInner, o.weightOuter) },
      uColorInner: { value: new Color(1.0, 0.93, 0.78) },
      uColorOuter: { value: new Color(1.0, 0.72, 0.42) },
    },
    side: BackSide,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
}
