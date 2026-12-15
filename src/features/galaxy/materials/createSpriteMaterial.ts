import type { RootState } from '@react-three/fiber'
import type { IUniform } from 'three'
import { ShaderMaterial, type Texture } from 'three'
import { applyLayerBlending } from '@/engine/rendering'
import fragmentShader from '../shaders/sprite.frag.glsl?raw'
import vertexShader from '../shaders/sprite.vert.glsl?raw'
import { logDepthUniforms } from './shaderChunks'
import { updateCameraUniforms } from './cameraUniforms'

export interface SpriteMaterialOptions {
  atlas: Texture
  additive: boolean
  opacity: number
  /** Bán kính pixel (CSS) bắt đầu mờ khi sprite quá to trên màn hình. */
  maxPx: number
  minPx: number
  /** Bán kính lõi để bụi phía sau lõi không che lõi (0 = tắt). */
  coreRadius?: number
  /** Hệ số ép dẹt theo trục Y thế giới (1 = billboard tròn). */
  flattenY?: number
  /** Hệ số alpha khi nhìn song song mặt phẳng đĩa (1 = không đổi). */
  edgeOnAlpha?: number
}

export function createSpriteMaterial(o: SpriteMaterialOptions): ShaderMaterial {
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      ...logDepthUniforms(),
      uAtlas: { value: o.atlas },
      uAdditive: { value: o.additive ? 1 : 0 },
      uOpacity: { value: o.opacity },
      uSizeScale: { value: 1 },
      uMaxPx: { value: o.maxPx },
      uMinPx: { value: o.minPx },
      uCoreRadius: { value: o.coreRadius ?? 0 },
      uFlattenY: { value: o.flattenY ?? 1 },
      uEdgeOnAlpha: { value: o.edgeOnAlpha ?? 1 },
    },
  })
  // Vẽ vào LowResLayer: rgb cộng sáng, alpha = độ truyền qua (bụi).
  applyLayerBlending(material)
  return material
}

/** Cập nhật uniform phụ thuộc viewport mỗi frame (gọi trong useFrame). */
export function updateSpriteUniforms(
  uniforms: Record<string, IUniform>,
  state: RootState,
  maxPxFraction: number,
  minPx: number,
) {
  updateCameraUniforms(uniforms, state)
  uniforms.uMaxPx.value = state.gl.domElement.height * maxPxFraction
  uniforms.uMinPx.value = minPx * state.gl.getPixelRatio()
}
