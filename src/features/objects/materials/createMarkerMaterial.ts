import { CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial } from 'three'
import fragmentShader from '../shaders/marker.frag.glsl?raw'
import vertexShader from '../shaders/marker.vert.glsl?raw'

/** Vật liệu marker: premultiplied alpha, không depth (vẽ trong OverlayLayer, đè lên cảnh). */
export function createMarkerMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uPixelRatio: { value: 1 },
      uTime: { value: 0 },
    },
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
}
