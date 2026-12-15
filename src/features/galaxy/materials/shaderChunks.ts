import { ShaderChunk } from 'three'
import logDepth from '../shaders/chunks/logdepth.glsl?raw'

// Đăng ký chunk dùng chung để shader viết `#include <cosmos_logdepth>`.
;(ShaderChunk as Record<string, string>).cosmos_logdepth = logDepth

/** Uniform mặc định cho chunk log depth (giá trị thật cập nhật mỗi frame). */
export const logDepthUniforms = () => ({ uLogDepthFC: { value: 0 } })
