import type { Quaternion } from 'three'

type FrameReader = (out: Quaternion) => void

let provider: FrameReader | null = null

/** SkyScene đăng ký hệ tại chỗ của frame hiện tại; camera đọc qua `skyFrame`. */
export function registerSkyFrame(fn: FrameReader): () => void {
  provider = fn
  return () => {
    if (provider === fn) provider = null
  }
}

export const skyFrame: FrameReader = (out) => provider?.(out)
