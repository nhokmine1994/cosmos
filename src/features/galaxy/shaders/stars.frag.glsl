#include <common>
#include <logdepthbuf_pars_fragment>

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(uv, uv);
  if (d2 > 1.0) discard;
  // Lõi sắc + quầng mềm.
  float core = exp(-d2 * 7.0);
  float halo = (1.0 - d2) * 0.25;
  float intensity = (core + halo) * vAlpha;
  gl_FragColor = vec4(vColor * intensity, 1.0);
  #include <logdepthbuf_fragment>
}
