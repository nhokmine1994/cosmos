import { createPortal, useFrame, useThree, type RootState } from '@react-three/fiber'
import { useEffect, useMemo, type ReactNode } from 'react'
import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OneFactor,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  SrcAlphaFactor,
  WebGLRenderTarget,
} from 'three'
import { setFrameRenderer } from './frameRenderer'

interface LowResLayerProps {
  /** Tỉ lệ độ phân giải so với canvas (0.5 = 1/4 số pixel). */
  scale: number
  children: ReactNode
}

const COMPOSITE_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

// Ghép: kết quả = (cảnh + ánh sáng) · truyền_qua = cảnh · T + ánh_sáng · T.
// Xuất (L·T, T) với blend ONE / SRC_ALPHA.
const COMPOSITE_FRAG = /* glsl */ `
uniform sampler2D uLayer;
varying vec2 vUv;
void main() {
  vec4 t = texture2D(uLayer, vUv);
  gl_FragColor = vec4(t.rgb * t.a, t.a);
}`

/**
 * Vẽ các lớp con (sprite mềm: sáng khuếch tán, tinh vân, bụi) vào render target độ phân giải
 * thấp rồi ghép lên cảnh chính trong một pass toàn màn hình. Lớp con phải dùng
 * `applyLayerBlending` (rgb cộng sáng, alpha = độ truyền qua).
 *
 * Giới hạn: target không có depth → lớp con không bị vật thể đặc che. Khi có vật thể đặc
 * (hành tinh…) cần thêm depth thu nhỏ.
 */
export function LowResLayer({ scale, children }: LowResLayerProps) {
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)

  const layerScene = useMemo(() => new Scene(), [])
  const target = useMemo(
    () =>
      new WebGLRenderTarget(1, 1, {
        type: HalfFloatType,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
      }),
    [],
  )
  const composite = useMemo(() => {
    const g = new BufferGeometry()
    // Một tam giác phủ kín màn hình.
    g.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    )
    const m = new ShaderMaterial({
      vertexShader: COMPOSITE_VERT,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: { uLayer: { value: target.texture } },
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: SrcAlphaFactor,
      blendSrcAlpha: OneFactor,
      blendDstAlpha: SrcAlphaFactor,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    })
    const mesh = new Mesh(g, m)
    mesh.frustumCulled = false
    const scene = new Scene()
    scene.add(mesh)
    return { scene, camera: new OrthographicCamera(), mesh }
  }, [target])

  useEffect(() => {
    const w = Math.max(1, Math.round(size.width * dpr * scale))
    const h = Math.max(1, Math.round(size.height * dpr * scale))
    target.setSize(w, h)
  }, [size, dpr, scale, target])

  const render = useMemo(
    () =>
      ({ gl, scene, camera }: RootState) => {
        gl.setRenderTarget(target)
        gl.setClearColor(0x000000, 1) // rgb = 0 ánh sáng, a = 1 truyền qua hoàn toàn
        gl.clear(true, false, false)
        gl.render(layerScene, camera)
        gl.setRenderTarget(null)
        gl.render(scene, camera)
        const autoClear = gl.autoClear
        gl.autoClear = false
        gl.render(composite.scene, composite.camera)
        gl.autoClear = autoClear
      },
    [target, layerScene, composite],
  )

  useEffect(() => {
    setFrameRenderer(render)
    return () => setFrameRenderer(null)
  }, [render])

  useEffect(
    () => () => {
      target.dispose()
      composite.mesh.geometry.dispose()
      ;(composite.mesh.material as ShaderMaterial).dispose()
    },
    [target, composite],
  )

  // Ưu tiên 1: R3F ngừng tự render, frame do pipeline này vẽ.
  useFrame(render, 1)

  return <>{createPortal(children, layerScene)}</>
}
