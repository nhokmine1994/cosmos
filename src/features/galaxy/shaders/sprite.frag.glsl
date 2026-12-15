#include <common>
#include <logdepthbuf_pars_fragment>

uniform sampler2D uAtlas;
uniform float uAdditive;   // 1: cộng sáng (tinh vân), 0: phủ alpha (bụi)

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float a = texture2D(uAtlas, vUv).r * vAlpha;
  if (a < 0.002) discard;
  gl_FragColor = uAdditive > 0.5 ? vec4(vColor * a, 1.0) : vec4(vColor, a);
  #include <logdepthbuf_fragment>
}
