import { createPortal, type RootState } from '@react-three/fiber'
import { useEffect, useMemo, type ReactNode } from 'react'
import { Scene } from 'three'
import { registerOverlayPass } from './pipeline'

/**
 * Vẽ các con vào một scene riêng, sau toàn bộ hậu kỳ (bloom, lớp độ phân giải thấp), lên màn hình.
 * Dùng cho phần tử kiểu "giao diện trong không gian": marker thiên thể, vòng chọn, lưới.
 * Depth được xoá trước → lớp này không bị cảnh chính che; các con tự quyết depthTest với nhau.
 */
export function OverlayLayer({ children }: { children: ReactNode }) {
  const scene = useMemo(() => new Scene(), [])
  useEffect(
    () =>
      registerOverlayPass(({ gl, camera }: RootState) => {
        gl.setRenderTarget(null)
        gl.clear(false, true, false)
        gl.render(scene, camera)
      }),
    [scene],
  )
  return <>{createPortal(children, scene)}</>
}
