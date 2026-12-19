import { BackSide, ShaderMaterial, Vector3 } from 'three'

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}`

const FRAG = /* glsl */ `
uniform vec3 uUp;
uniform vec3 uSunDir;
// Bán kính camera tới tâm và bề dày khí quyển, theo bán kính Trái Đất.
uniform float uRadius;
uniform float uScaleHeight;
uniform float uOpacity;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float mu = dot(d, uUp);
  // Độ cao thấp nhất mà tia nhìn đi qua: nhìn xuống chân trời thì sát mặt đất, nhìn lên thì tại camera.
  float low = mu < 0.0 ? uRadius * sqrt(max(1.0 - mu * mu, 0.0)) - 1.0 : uRadius - 1.0;
  float density = exp(-max(low, 0.0) / uScaleHeight);
  float path = mu < 0.0 ? 1.0 : 1.0 / (1.0 + mu * 5.0);
  float day = smoothstep(-0.16, 0.22, dot(uUp, uSunDir));
  float toSun = max(dot(d, uSunDir), 0.0);
  vec3 zenith = vec3(0.1, 0.24, 0.55);
  vec3 horizon = vec3(0.45, 0.62, 0.85);
  // Hoàng hôn: chân trời phía Mặt Trời ngả cam khi Mặt Trời thấp.
  float dusk = (1.0 - smoothstep(0.02, 0.3, abs(dot(uUp, uSunDir)))) * pow(toSun, 3.0) * path;
  vec3 sky = mix(zenith, horizon, pow(path, 1.6)) * day;
  sky += vec3(0.75, 0.32, 0.1) * dusk * 0.8;
  float disc = pow(toSun, 350.0) * 0.6 + smoothstep(0.99988, 0.99995, toSun) * 2.5;
  sky += vec3(1.0, 0.92, 0.78) * disc * smoothstep(-0.04, 0.01, mu);
  float alpha = density * mix(0.18 + 0.4 * path, 1.0, day) * (0.55 + 0.45 * path);
  gl_FragColor = vec4(sky, clamp(alpha, 0.0, 1.0) * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/** Bầu trời nhìn từ trong / sát khí quyển: che sao ban ngày, trong suốt dần khi lên cao. */
export function createSkyMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uUp: { value: new Vector3(0, 1, 0) },
      uSunDir: { value: new Vector3(1, 0, 0) },
      uRadius: { value: 2 },
      uScaleHeight: { value: 0.002 },
      uOpacity: { value: 0 },
    },
  })
}
