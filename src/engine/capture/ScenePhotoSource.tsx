import { useStore } from '@react-three/fiber'
import { useEffect } from 'react'
import { useAppStore } from '@/stores/useAppStore'
import { useRenderQuality } from '../quality/renderQualityStore'
import { photoFrame } from './photoFrame'
import { photoPixelRatio } from './photoSize'
import { registerPhotoSource } from './photoSource'

/** Máy cảm ứng (bộ nhớ ít) hoặc đang phải hạ chất lượng thì không vẽ ảnh gấp đôi. */
function canDouble(): boolean {
  return (
    !window.matchMedia('(pointer: coarse)').matches &&
    useRenderQuality.getState().level === 0 &&
    useAppStore.getState().settings.quality !== 'low'
  )
}

/**
 * Cho phép chụp cảnh 3D. Không bật `preserveDrawingBuffer` (tốn thêm một lần chép mỗi frame): lúc
 * chụp mới vẽ riêng một frame cỡ ảnh, chép ra, rồi trả lại cỡ cũ và vẽ lại; tất cả trong cùng một
 * tác vụ nên màn hình không kịp hiện frame trung gian.
 */
export function ScenePhotoSource() {
  const store = useStore()
  useEffect(
    () =>
      registerPhotoSource((copy) => {
        const state = store.getState()
        const { gl, size } = state
        if (gl.getContext().isContextLost()) throw new Error('WebGL context lost')
        const ratio = gl.getPixelRatio()
        // Chạy cả vòng useFrame chứ không chỉ vẽ: cỡ sao, marker tính lại theo tỉ lệ pixel mới.
        const draw = () => state.advance(performance.now())
        try {
          photoFrame.active = true
          gl.setPixelRatio(
            photoPixelRatio({
              width: size.width,
              height: size.height,
              dpr: window.devicePixelRatio,
              maxSide: gl.capabilities.maxTextureSize,
              double: canDouble(),
            }),
          )
          draw()
          return copy(gl.domElement)
        } finally {
          photoFrame.active = false
          gl.setPixelRatio(ratio)
          draw()
        }
      }),
    [store],
  )
  return null
}
