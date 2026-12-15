#include <cosmos_logdepth>

varying vec3 vLocalPos;

void main() {
  vLocalPos = position;
  gl_Position = applyLogDepth(projectionMatrix * modelViewMatrix * vec4(position, 1.0));
}
