
uniform sampler2D uAtlas;
uniform float uAdditive;   // 1: lớp phát sáng (cộng vào rgb), 0: lớp che (nhân alpha = truyền qua)

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float a = texture2D(uAtlas, vUv).r * vAlpha;
  if (a < 0.002) discard;
  // Xem engine/rendering/layerBlending.ts.
  gl_FragColor = uAdditive > 0.5 ? vec4(vColor * a, 0.0) : vec4(0.0, 0.0, 0.0, a);
}
