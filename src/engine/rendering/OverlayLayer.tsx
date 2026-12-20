import { createPortal, type RootState } from '@react-three/fiber'
import { useEffect, useMemo, type ReactNode } from 'react'
import { Scene, type Camera } from 'three'
import { photoFrame } from '../capture/photoFrame'
import { registerOverlayPass } from './pipeline'

/**
 * Vẽ các con vào một scene riêng, sau toàn bộ hậu kỳ (bloom, lớp độ phân giải thấp), lên màn hình.
 * Dùng cho phần tử kiểu "giao diện trong không gian": marker thiên thể, vòng chọn, lưới.
 * Là giao diện nên không có trong ảnh chụp.
 * Depth được xoá trước → lớp này không bị cảnh chính che; các con tự quyết depthTest với nhau.
 */
interface OverlayLayerProps {
  children: ReactNode
  /** Camera riêng (vd. camera Hệ Mặt Trời); mặc định camera của canvas. */
  camera?: Camera
}

export function OverlayLayer({ children, camera: ownCamera }: OverlayLayerProps) {
  const scene = useMemo(() => new Scene(), [])
  useEffect(
    () =>
      registerOverlayPass(({ gl, camera }: RootState) => {
        if (photoFrame.active) return
        gl.setRenderTarget(null)
        gl.clear(false, true, false)
        gl.render(scene, ownCamera ?? camera)
      }),
    [scene, ownCamera],
  )
  return <>{createPortal(children, scene)}</>
}
