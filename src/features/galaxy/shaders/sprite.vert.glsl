// Billboard instanced: mỗi instance là một quad luôn quay mặt về camera.
#include <common>
#include <logdepthbuf_pars_vertex>

attribute vec3 iOffset;
attribute vec3 iColor;
attribute float iScale;
attribute float iAlpha;
attribute float iRotation;
attribute float iCell;

uniform float uSizeScale;   // chiều cao viewport (px) / (2·tan(fov/2))
uniform float uMaxPx;       // bán kính pixel bắt đầu mờ (chống phủ kín màn hình / tốn fill-rate)
uniform float uMinPx;       // bán kính pixel dưới mức này thì mờ đi (quá nhỏ, vô ích)
uniform float uOpacity;
uniform float uFlattenY;    // ép dẹt theo trục Y thế giới (1 = billboard tròn)
uniform float uEdgeOnAlpha;  // hệ số alpha khi nhìn song song mặt phẳng đĩa (bù cộng dồn)
uniform float uCoreRadius;  // >0: bụi nằm sau lõi (theo hướng nhìn) bớt che lõi

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec4 mv = modelViewMatrix * vec4(iOffset, 1.0);
  float dist = max(-mv.z, 1e-3);
  float radiusPx = iScale * uSizeScale / dist;

  float fade = smoothstep(uMinPx * 0.5, uMinPx, radiusPx);
  fade *= 1.0 - smoothstep(uMaxPx * 0.5, uMaxPx, radiusPx);
  // Camera xuyên qua sprite: mờ hẳn trước khi chạm.
  fade *= smoothstep(iScale * 0.3, iScale * 1.2, dist);

  // Không có depth giữa các lớp trong suốt: bụi nằm SAU lõi vẫn sẽ phủ tối lõi.
  // Ước lượng: bụi gần tâm mà xa camera hơn tâm thiên hà thì giảm độ che.
  if (uCoreRadius > 0.0) {
    float centerDepth = -(modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).z;
    float behind = smoothstep(0.0, uCoreRadius * 0.5, dist - centerDepth);
    float nearCore = 1.0 - smoothstep(uCoreRadius * 1.5, uCoreRadius * 3.0, length(iOffset));
    fade *= 1.0 - 0.9 * behind * nearCore;
  }

  float c = cos(iRotation);
  float s = sin(iRotation);
  vec2 corner = vec2(c * position.x - s * position.y, s * position.x + c * position.y);
  // Dựng quad trong không gian thế giới từ trục phải/lên của camera rồi ép trục Y:
  // nhìn từ trên vẫn tròn, nhìn ngang thành dải mỏng nằm trong mặt phẳng đĩa.
  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 worldCorner = (camRight * corner.x + camUp * corner.y) * iScale;
  worldCorner.y *= uFlattenY;
  // Sprite đã mờ hẳn thì thu về một điểm để GPU không phải tô pixel nào.
  worldCorner *= step(0.001, fade);
  vec4 worldPos = modelMatrix * vec4(iOffset, 1.0) + vec4(worldCorner, 0.0);

  // Nhìn ngang đĩa, tia nhìn đi qua rất nhiều sprite → giảm alpha từng sprite để tổng không đặc quánh.
  vec3 viewDir = normalize(worldPos.xyz - cameraPosition);
  fade *= mix(uEdgeOnAlpha, 1.0, abs(viewDir.y));

  vec2 cell = vec2(mod(iCell, 2.0), floor(iCell / 2.0));
  vUv = (uv + cell) * 0.5;
  vColor = iColor;
  vAlpha = iAlpha * uOpacity * fade;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
  #include <logdepthbuf_vertex>
}
