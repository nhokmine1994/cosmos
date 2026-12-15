import {
  AddEquation,
  BufferAttribute,
  DataTexture,
  BufferGeometry,
  CustomBlending,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NoBlending,
  OneFactor,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { COMPOSITE_FRAG, DOWN_FRAG, FULLSCREEN_VERT, PREFILTER_FRAG, UP_FRAG } from './bloomShaders'

export interface BloomSettings {
  /** Độ phân giải mức đầu so với màn hình: 1/2 (đẹp) hoặc 1/4 (rẻ). */
  startScale: 0.5 | 0.25
  /** Số mức thu nhỏ (mỗi mức ½). Càng nhiều quầng càng rộng. */
  levels: number
  /** Ngưỡng độ sáng (0–1, ảnh 8 bit) bắt đầu toả sáng. */
  threshold: number
  knee: number
  intensity: number
}

/** Lớp phủ "trống": không ánh sáng, truyền qua hoàn toàn. */
const NO_OVERLAY = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
NO_OVERLAY.needsUpdate = true

/**
 * Bloom kiểu dual filter: lọc sáng + thu nhỏ → chuỗi mip → phóng to cộng dồn → ghép.
 * Logic three.js thuần (không React). Cảnh phải được vẽ vào `sceneTarget` trước khi `render`.
 * Chi phí chính: một target RGBA8 toàn màn hình (ghi khi vẽ cảnh + đọc một lần khi ghép).
 */
export class BloomEffect {
  readonly sceneTarget: WebGLRenderTarget
  private mips: WebGLRenderTarget[] = []
  private settings: BloomSettings
  private readonly size = new Vector2()
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera()
  private readonly quad: Mesh
  private readonly prefilter: ShaderMaterial
  private readonly down: ShaderMaterial
  private readonly up: ShaderMaterial
  private readonly composite: ShaderMaterial

  constructor(settings: BloomSettings) {
    this.settings = settings
    this.sceneTarget = new WebGLRenderTarget(1, 1, {
      type: UnsignedByteType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      depthBuffer: true,
    })
    const geometry = new BufferGeometry()
    geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    )
    const pass = (fragmentShader: string, uniforms: Record<string, { value: unknown }>) =>
      new ShaderMaterial({
        vertexShader: FULLSCREEN_VERT,
        fragmentShader,
        uniforms,
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
      })
    this.prefilter = pass(PREFILTER_FRAG, {
      tSrc: { value: null },
      uOffset: { value: new Vector2() },
      uThreshold: { value: settings.threshold },
      uKnee: { value: settings.knee },
    })
    this.down = pass(DOWN_FRAG, { tSrc: { value: null }, uOffset: { value: new Vector2() } })
    this.up = pass(UP_FRAG, { tSrc: { value: null }, uOffset: { value: new Vector2() } })
    this.up.blending = CustomBlending
    this.up.blendEquation = AddEquation
    this.up.blendSrc = OneFactor
    this.up.blendDst = OneFactor
    this.composite = pass(COMPOSITE_FRAG, {
      tScene: { value: this.sceneTarget.texture },
      tBloom: { value: null },
      tOverlay: { value: NO_OVERLAY },
      uIntensity: { value: settings.intensity },
    })
    this.quad = new Mesh(geometry, this.prefilter)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }

  configure(settings: BloomSettings) {
    const rebuild =
      settings.startScale !== this.settings.startScale || settings.levels !== this.settings.levels
    this.settings = settings
    this.prefilter.uniforms.uThreshold.value = settings.threshold
    this.prefilter.uniforms.uKnee.value = settings.knee
    this.composite.uniforms.uIntensity.value = settings.intensity
    if (rebuild) this.resizeMips()
  }

  /** Lớp phủ (rgb ánh sáng, a truyền qua) được ghép trong pass cuối; null = không có. */
  setOverlay(texture: Texture | null) {
    this.composite.uniforms.tOverlay.value = texture ?? NO_OVERLAY
  }

  /** Gọi mỗi frame với kích thước drawing buffer; chỉ cấp phát lại khi đổi. */
  setSize(width: number, height: number) {
    if (width === this.size.x && height === this.size.y) return
    this.size.set(width, height)
    this.sceneTarget.setSize(width, height)
    this.resizeMips()
  }

  private resizeMips() {
    for (const m of this.mips) m.dispose()
    this.mips = []
    let w = Math.max(1, Math.round(this.size.x * this.settings.startScale))
    let h = Math.max(1, Math.round(this.size.y * this.settings.startScale))
    for (let i = 0; i < this.settings.levels && w >= 2 && h >= 2; i++) {
      this.mips.push(
        new WebGLRenderTarget(w, h, {
          type: HalfFloatType,
          minFilter: LinearFilter,
          magFilter: LinearFilter,
          depthBuffer: false,
        }),
      )
      w = Math.max(1, w >> 1)
      h = Math.max(1, h >> 1)
    }
  }

  private draw(gl: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget | null) {
    this.quad.material = material
    gl.setRenderTarget(target)
    gl.render(this.scene, this.camera)
  }

  /** Đọc `sceneTarget`, ghi kết quả cuối ra màn hình (target null). */
  render(gl: WebGLRenderer) {
    const mips = this.mips
    const autoClear = gl.autoClear
    gl.autoClear = false
    if (mips.length === 0) {
      this.composite.uniforms.tBloom.value = this.sceneTarget.texture
      this.composite.uniforms.uIntensity.value = 0
      this.draw(gl, this.composite, null)
      gl.autoClear = autoClear
      return
    }

    // Lọc sáng: offset ±(ratio/2 − 0.5) texel nguồn → 4 mẫu bilinear phủ ô ratio×ratio.
    const ratio = 1 / this.settings.startScale
    const k = ratio / 2 - 0.5
    this.prefilter.uniforms.tSrc.value = this.sceneTarget.texture
    ;(this.prefilter.uniforms.uOffset.value as Vector2).set(k / this.size.x, k / this.size.y)
    this.draw(gl, this.prefilter, mips[0])

    for (let i = 1; i < mips.length; i++) {
      const src = mips[i - 1]
      this.down.uniforms.tSrc.value = src.texture
      ;(this.down.uniforms.uOffset.value as Vector2).set(1 / src.width, 1 / src.height)
      this.draw(gl, this.down, mips[i])
    }
    for (let i = mips.length - 1; i > 0; i--) {
      const src = mips[i]
      this.up.uniforms.tSrc.value = src.texture
      ;(this.up.uniforms.uOffset.value as Vector2).set(0.5 / src.width, 0.5 / src.height)
      this.draw(gl, this.up, mips[i - 1])
    }

    this.composite.uniforms.tBloom.value = mips[0].texture
    this.composite.uniforms.uIntensity.value = this.settings.intensity / mips.length
    this.draw(gl, this.composite, null)
    gl.autoClear = autoClear
  }

  dispose() {
    this.sceneTarget.dispose()
    for (const m of this.mips) m.dispose()
    this.quad.geometry.dispose()
    for (const m of [this.prefilter, this.down, this.up, this.composite]) m.dispose()
  }
}
