varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(uv, uv);
  if (d2 > 1.0) discard;
  gl_FragColor = vec4(vColor * vAlpha * (1.0 - d2 * 0.6), 1.0);
}
