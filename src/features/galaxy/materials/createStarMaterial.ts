import { AdditiveBlending, ShaderMaterial, Vector2 } from 'three'
import fragmentShader from '../shaders/stars.frag.glsl?raw'
import vertexShader from '../shaders/stars.vert.glsl?raw'
import { STAR_COLOR_RANGE, STAR_SIZE_RANGE } from './packStarAttributes'
import { logDepthUniforms } from './shaderChunks'

export interface StarMaterialOptions {
  baseSize: number
  minSize: number
  maxSize: number
  brightness: number
}

/** Vật liệu cộng sáng cho đám sao. Không ghi depth: thứ tự vẽ không quan trọng. */
export function createStarMaterial(o: StarMaterialOptions): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      ...logDepthUniforms(),
      uUnpack: { value: new Vector2(STAR_COLOR_RANGE, STAR_SIZE_RANGE) },
      uBaseSize: { value: o.baseSize },
      uSizeScale: { value: 1 },
      uMinSize: { value: o.minSize },
      uMaxSize: { value: o.maxSize },
      uBrightness: { value: o.brightness },
    },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
}
