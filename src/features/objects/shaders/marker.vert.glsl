// Marker thiên thể (điểm): kích thước px và độ đậm do CPU tính mỗi frame (markerAppearance.ts).
attribute vec3 aColor;
attribute float aSize;   // đường kính, CSS px (0 = ẩn)
attribute float aAlpha;
attribute float aShape;  // MARKER_SHAPE

uniform float uPixelRatio;
uniform float uTime;

varying vec3 vColor;
varying float vAlpha;
varying float vShape;
varying float vSizePx;

void main() {
  vColor = aColor;
  vAlpha = aAlpha;
  vShape = aShape;
  vSizePx = aSize * uPixelRatio;
  gl_PointSize = vSizePx;
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  // Ẩn (lớp tắt) → đẩy ra ngoài clip, không rasterize.
  if (aSize <= 0.0) clip = vec4(2.0, 2.0, 2.0, 1.0);
  gl_Position = clip;
}
