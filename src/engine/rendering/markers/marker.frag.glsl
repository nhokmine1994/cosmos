// Xuất màu premultiplied (blend ONE, ONE_MINUS_SRC_ALPHA): rgb có thể vượt alpha → phần lõi cộng sáng.
uniform float uTime;

varying vec3 vColor;
varying float vAlpha;
varying float vShape;
varying float vSizePx;

// Vành tròn mảnh bán kính r, độ dày w (đơn vị bán kính chuẩn hoá), khử răng cưa theo px.
float ring(float d, float r, float w) {
  float aa = 1.5 / max(vSizePx * 0.5, 1.0);
  return 1.0 - smoothstep(w * 0.5, w * 0.5 + aa, abs(d - r));
}

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float d = length(uv);
  if (d > 1.0) discard;
  vec4 c = vec4(0.0);

  if (vShape < 0.5) {
    // Sao: lõi sáng + quầng.
    float core = exp(-d * d * 18.0);
    float halo = exp(-d * d * 4.0) * 0.35;
    float i = core + halo;
    c = vec4(mix(vColor, vec3(1.0), core * 0.6) * i, i * 0.6);
  } else if (vShape < 1.5) {
    // Tinh vân: đĩa mờ + vành mảnh.
    float fill = (1.0 - d * d) * 0.12;
    float edge = ring(d, 0.9, 0.04) * 0.55;
    c = vec4(vColor * (fill + edge), fill + edge);
  } else if (vShape < 2.5) {
    // Lỗ đen: lõi đen đặc + vành bồi tụ cam.
    float disk = ring(d, 0.62, 0.22) * (0.6 + 0.4 * cos(atan(uv.y, uv.x) * 1.0 - 0.6));
    float shadow = 1.0 - smoothstep(0.42, 0.48, d);
    c = vec4(vColor * disk * 1.3, max(shadow, disk));
  } else if (vShape < 3.5) {
    // Vòng chọn: vành + 4 vạch quay chậm.
    float a = atan(uv.y, uv.x) + uTime * 0.4;
    float ticks = step(0.92, abs(cos(a * 2.0))) * ring(d, 0.86, 0.12);
    float i = max(ring(d, 0.86, 0.035), ticks);
    c = vec4(vec3(0.55, 0.85, 1.0) * i, i);
  } else if (vShape > 4.5) {
    // Hành tinh / vệ tinh: chấm đặc + viền mảnh (đọc rõ trên nền sao).
    float dot_ = 1.0 - smoothstep(0.38, 0.38 + 1.5 / max(vSizePx * 0.5, 1.0), d);
    float rim = ring(d, 0.78, 0.06) * 0.7;
    c = vec4(vColor * (dot_ + rim), max(dot_, rim));
  } else {
    // Rê chuột: vành mờ.
    float i = ring(d, 0.86, 0.03) * 0.5;
    c = vec4(vec3(1.0) * i, i);
  }
  gl_FragColor = c * vAlpha;
}
