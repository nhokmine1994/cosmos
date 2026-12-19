import type { RootState } from '@react-three/fiber'
import { getCameraRig } from './camera/rigApi'
import { getSystemNavigator, systemViewpoint, type SystemNavigator } from './camera/systemScale'
import { renderFrame } from './rendering/frameRenderer'
import { useRenderQuality } from './quality/renderQualityStore'
import { useAppStore } from '@/stores/useAppStore'
import { useCreationStore } from '@/stores/useCreationStore'
import { useSurfaceStore } from '@/stores/useSurfaceStore'
import type { AppSettings } from '@/types/app'

interface GpuStats {
  frames: number
  medianMs: number
  p95Ms: number
  maxMs: number
  canvas: [number, number]
}

interface DevHandle {
  get: () => RootState
  /** Đặt camera và nhìn về một điểm (chỉ dùng để chụp/đo). */
  view: (pos: [number, number, number], target?: [number, number, number]) => void
  /** Đo thời gian GPU thực của mỗi frame bằng EXT_disjoint_timer_query_webgl2. */
  measureGpu: (frames?: number) => Promise<GpuStats | string>
  /**
   * Render liên tiếp `renders` frame (GPU luôn bận nên chạy ở xung thật) rồi đồng bộ bằng readPixels,
   * lặp `rounds` vòng, trả về ms trung bình mỗi frame (CPU + GPU) của vòng tốt nhất. Đáng tin hơn
   * measureGpu khi tab bị bóp rAF.
   */
  benchmark: (
    renders?: number,
    rounds?: number,
  ) => Promise<{ msPerFrame: number; fpsGpuBound: number } | string>
  /** Bậc chất lượng tự động hiện tại (xem engine/quality). */
  quality: () => object
  /** Ép bậc chất lượng (0 = đẹp nhất); null = trả lại chế độ tự động. */
  forceQuality: (level: number | null) => void
  /** Đọc/ghi cài đặt người dùng của app đang chạy (vd. `settings({ quality: 'low' })`). */
  settings: (patch?: Partial<AppSettings>) => AppSettings
  /** Store Creation Studio của app đang chạy (thử tạo / hoàn tác từ console). */
  creation: typeof useCreationStore
  /** Trạng thái mặt đất (độ cao, toạ độ, đang tải, mất mạng). */
  surface: () => ReturnType<typeof useSurfaceStore.getState>
  /** Camera hệ (AU) và vị trí / bán kính / độ cao địa hình của thiên thể. */
  system: () => { viewpoint: typeof systemViewpoint; navigator: SystemNavigator | null }
  /** API camera (focusSystemBody, getView…). */
  rig: typeof getCameraRig
}

declare global {
  interface Window {
    /** Chỉ có ở dev: truy cập renderer/camera/scene từ console để debug và đo đạc. */
    __cosmos?: DevHandle
  }
}

/**
 * Đo GPU bằng timer query bao quanh toàn bộ một frame (từ lần clear này tới lần clear sau).
 * Không phụ thuộc vsync hay việc tab bị bóp rAF khi chạy nền, nên so sánh được giữa các lần đo.
 */
async function measureGpu(gl: WebGL2RenderingContext, frames = 30): Promise<GpuStats | string> {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  if (!ext) return 'EXT_disjoint_timer_query_webgl2 không khả dụng'
  const results: number[] = []
  const pending: WebGLQuery[] = []
  let active: WebGLQuery | null = null
  const original = gl.clear.bind(gl)
  gl.clear = (mask: number) => {
    if (active) {
      gl.endQuery(ext.TIME_ELAPSED_EXT)
      pending.push(active)
    }
    active = gl.createQuery()
    gl.beginQuery(ext.TIME_ELAPSED_EXT, active)
    original(mask)
  }
  const start = performance.now()
  while (results.length < frames && performance.now() - start < 30_000) {
    await new Promise((r) => setTimeout(r, 50))
    for (let i = pending.length - 1; i >= 0; i--) {
      const q = pending[i]
      if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
        if (!gl.getParameter(ext.GPU_DISJOINT_EXT))
          results.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6)
        gl.deleteQuery(q)
        pending.splice(i, 1)
      }
    }
  }
  gl.clear = original
  if (active) gl.endQuery(ext.TIME_ELAPSED_EXT)
  results.sort((a, b) => a - b)
  const at = (p: number) =>
    +results[Math.min(results.length - 1, Math.floor(results.length * p))].toFixed(2)
  return {
    frames: results.length,
    medianMs: at(0.5),
    p95Ms: at(0.95),
    maxMs: at(1),
    canvas: [gl.drawingBufferWidth, gl.drawingBufferHeight],
  }
}

async function benchmark(state: RootState, renders = 120, rounds = 3) {
  const gl = state.gl.getContext()
  const pixel = new Uint8Array(4)
  // readPixels buộc CPU chờ GPU xong mọi lệnh trước đó → đo được thời gian thực của cả lô.
  const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  let best = Infinity
  for (let r = 0; r < rounds; r++) {
    sync()
    const t0 = performance.now()
    for (let i = 0; i < renders; i++) renderFrame(state)
    sync()
    best = Math.min(best, (performance.now() - t0) / renders)
    await new Promise((res) => setTimeout(res, 0))
  }
  return { msPerFrame: +best.toFixed(3), fpsGpuBound: Math.round(1000 / best) }
}

export function exposeDevHandle(state: RootState) {
  if (!import.meta.env.DEV) return
  window.__cosmos = {
    get: () => state.get(),
    view: (pos, target = [0, 0, 0]) => {
      const rig = getCameraRig()
      if (rig) return rig.setPose(pos, target)
      const { camera } = state.get()
      camera.position.set(...pos)
      camera.lookAt(...target)
    },
    quality: () => {
      const { level, step, fps, frameCostMs } = useRenderQuality.getState()
      const dpr = state.get().viewport.dpr
      return { level, ...step, fps: Math.round(fps), frameCostMs: +frameCostMs.toFixed(2), dpr }
    },
    forceQuality: (level) => useRenderQuality.getState().setOverride(level),
    creation: useCreationStore,
    rig: getCameraRig,
    surface: () => useSurfaceStore.getState(),
    system: () => ({ viewpoint: systemViewpoint, navigator: getSystemNavigator() }),
    settings: (patch) => {
      if (patch) useAppStore.getState().updateSettings(patch)
      return useAppStore.getState().settings
    },
    benchmark: (renders, rounds) => benchmark(state.get(), renders, rounds),
    measureGpu: (frames) => measureGpu(state.gl.getContext() as WebGL2RenderingContext, frames),
  }
}
