// Log depth tính ở vertex (không ghi gl_FragDepth → giữ early-Z, rẻ hơn nhiều cho điểm/sprite).
// Cho cùng giá trị depth như logdepthbuf_fragment của three.js tại đỉnh:
//   depth = log2(1 + w) · FC / 2, với FC = 2 / log2(far + 1).
// Sai số chỉ do nội suy tuyến tính trong primitive — không đáng kể với điểm và sprite nhỏ.
// uLogDepthFC = 0 → tắt (renderer không bật logarithmicDepthBuffer).
uniform float uLogDepthFC;

vec4 applyLogDepth(vec4 clip) {
  if (uLogDepthFC > 0.0) {
    clip.z = (log2(max(1e-6, 1.0 + clip.w)) * uLogDepthFC - 1.0) * clip.w;
  }
  return clip;
}
