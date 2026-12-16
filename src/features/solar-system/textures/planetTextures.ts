import { fbm3 } from './noise'

/** Yêu cầu sinh texture: khoá hành tinh + kích thước (tối đa 2048 × 1024). */
export interface TextureRequest {
  key: string
  width: number
  height: number
}

type Rgb = [number, number, number]
const hex = (h: string): Rgb => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
]
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Bảng màu theo vị trí 0–1 (nội suy tuyến tính). */
function ramp(stops: [number, string][], t: number): Rgb {
  const c = stops.map(([p, h]) => [p, hex(h)] as const)
  if (t <= c[0][0]) return c[0][1]
  for (let k = 1; k < c.length; k++) {
    if (t <= c[k][0]) return mix(c[k - 1][1], c[k][1], (t - c[k - 1][0]) / (c[k][0] - c[k - 1][0]))
  }
  return c[c.length - 1][1]
}

/** Một điểm trên mặt cầu đơn vị (vĩ độ, kinh độ radian) → màu. Nhiễu 3D trên mặt cầu → không có đường nối. */
type Shader = (x: number, y: number, z: number, lat: number) => Rgb

/** Hành tinh khí: dải theo vĩ độ, nhiễu kéo dài theo kinh độ (gió đới). */
function gasGiant(
  stops: [number, string][],
  bands: number,
  turbulence: number,
  seed: number,
): Shader {
  return (x, y, z, lat) => {
    const warp = fbm3(x * 3, y * 9, z * 3, seed, 4) - 0.5
    const v = Math.sin((lat + warp * turbulence) * bands) * 0.5 + 0.5
    const fine = fbm3(x * 2, y * 40, z * 2, seed + 5, 3)
    return ramp(stops, clamp01(v * 0.8 + fine * 0.2))
  }
}

/** Hành tinh đá: địa hình fbm + hố (độ sáng). */
function rocky(stops: [number, string][], scale: number, seed: number): Shader {
  return (x, y, z) => {
    const h = fbm3(x * scale, y * scale, z * scale, seed, 6)
    const craters = fbm3(x * scale * 4, y * scale * 4, z * scale * 4, seed + 9, 3)
    return ramp(stops, clamp01(h * 0.85 + (craters - 0.5) * 0.35))
  }
}

const SHADERS: Record<string, Shader> = {
  mercury: rocky(
    [
      [0, '#4d4a47'],
      [0.45, '#8a857f'],
      [0.7, '#a9a39c'],
      [1, '#cfc9c1'],
    ],
    4,
    11,
  ),
  moon: rocky(
    [
      [0, '#4f4c49'],
      [0.5, '#8c8882'],
      [1, '#d4d0c8'],
    ],
    3.5,
    21,
  ),
  mars: (x, y, z, lat) => {
    const h = fbm3(x * 3, y * 3, z * 3, 31, 6)
    const base = ramp(
      [
        [0, '#5c2a17'],
        [0.4, '#9c4a2a'],
        [0.6, '#c1663f'],
        [1, '#dfa27a'],
      ],
      h,
    )
    // Chỏm băng ở hai cực.
    return mix(base, [235, 235, 240], smooth(1.25, 1.4, Math.abs(lat) + (h - 0.5) * 0.3))
  },
  venus: (x, y, z, lat) => {
    const swirl = fbm3(x * 2 + lat * 2, y * 6, z * 2, 41, 5)
    return ramp(
      [
        [0, '#b98d4f'],
        [0.5, '#e3c38b'],
        [1, '#f6e6c2'],
      ],
      swirl,
    )
  },
  earth: (x, y, z, lat) => {
    const h = fbm3(x * 2.2, y * 2.2, z * 2.2, 51, 7)
    const land = h > 0.53
    const polar = Math.abs(lat) + (h - 0.5) * 0.4
    let c: Rgb = land
      ? ramp(
          [
            [0.53, '#5c7a3a'],
            [0.6, '#8a8045'],
            [0.68, '#a88b5e'],
            [0.78, '#d9d4c7'],
          ],
          h,
        )
      : ramp(
          [
            [0.3, '#0b2346'],
            [0.5, '#164e86'],
            [0.53, '#2f7fae'],
          ],
          h,
        )
    // Sa mạc quanh chí tuyến.
    if (land)
      c = mix(c, hex('#c9a56a'), smooth(0.2, 0.45, 1 - Math.abs(Math.abs(lat) - 0.4) * 3) * 0.6)
    c = mix(c, [240, 244, 248], smooth(1.15, 1.3, polar))
    // Mây (nướng sẵn vào texture).
    const cloud = fbm3(x * 4 + 7, y * 4, z * 4, 57, 5)
    return mix(c, [250, 250, 252], smooth(0.55, 0.75, cloud) * 0.8)
  },
  jupiter: gasGiant(
    [
      [0, '#7a5638'],
      [0.3, '#b9875c'],
      [0.5, '#e8d2ad'],
      [0.7, '#c9a27a'],
      [1, '#f2e6cf'],
    ],
    14,
    0.18,
    61,
  ),
  saturn: gasGiant(
    [
      [0, '#a88a5c'],
      [0.5, '#d9c08c'],
      [1, '#f1e2bb'],
    ],
    18,
    0.08,
    71,
  ),
  uranus: gasGiant(
    [
      [0, '#86c5d1'],
      [0.5, '#9fd3dc'],
      [1, '#bfe6eb'],
    ],
    10,
    0.04,
    81,
  ),
  neptune: gasGiant(
    [
      [0, '#2c4aa8'],
      [0.5, '#4f6fd6'],
      [1, '#7f9cf0'],
    ],
    12,
    0.1,
    91,
  ),
}

/**
 * Bề mặt của hành tinh tự tạo: thang xám (độ sáng), vật liệu tô theo màu người dùng chọn.
 * Khoá `custom-<bề mặt>`.
 */
const CUSTOM_SHADERS: Record<string, Shader> = {
  'custom-rocky': rocky(
    [
      [0, '#404040'],
      [0.5, '#8c8c8c'],
      [1, '#dadada'],
    ],
    4,
    201,
  ),
  'custom-desert': (x, y, z, lat) => {
    const h = fbm3(x * 2.5, y * 2.5, z * 2.5, 211, 5)
    const dunes = Math.sin((x + fbm3(x * 3, y * 3, z * 3, 213, 3)) * 40) * 0.5 + 0.5
    const v = clamp01(h * 0.75 + dunes * 0.12 + 0.12)
    return mix(
      ramp(
        [
          [0, '#707070'],
          [0.5, '#b8b8b8'],
          [1, '#ececec'],
        ],
        v,
      ),
      [250, 250, 250],
      smooth(1.3, 1.45, Math.abs(lat)),
    )
  },
  'custom-ocean': (x, y, z, lat) => {
    const h = fbm3(x * 2.2, y * 2.2, z * 2.2, 221, 7)
    let c: Rgb =
      h > 0.55
        ? ramp(
            [
              [0.55, '#9a9a9a'],
              [0.75, '#d4d4d4'],
            ],
            h,
          )
        : ramp(
            [
              [0.3, '#2a2a2a'],
              [0.55, '#585858'],
            ],
            h,
          )
    c = mix(c, [255, 255, 255], smooth(1.15, 1.3, Math.abs(lat) + (h - 0.5) * 0.4))
    const cloud = fbm3(x * 4 + 3, y * 4, z * 4, 227, 5)
    return mix(c, [255, 255, 255], smooth(0.55, 0.75, cloud) * 0.7)
  },
  'custom-ice': (x, y, z) => {
    const h = fbm3(x * 3, y * 3, z * 3, 241, 5)
    const crack = Math.abs(fbm3(x * 8, y * 8, z * 8, 243, 4) - 0.5)
    const v = ramp(
      [
        [0, '#b4b4b4'],
        [0.6, '#e6e6e6'],
        [1, '#ffffff'],
      ],
      h,
    )
    return mix(v, [120, 120, 120], (1 - smooth(0.0, 0.03, crack)) * 0.6)
  },
  'custom-lava': (x, y, z) => {
    const crust = fbm3(x * 3, y * 3, z * 3, 251, 5)
    const vein = Math.abs(fbm3(x * 5, y * 5, z * 5, 253, 5) - 0.5)
    const base = ramp(
      [
        [0, '#151515'],
        [1, '#4a4a4a'],
      ],
      crust,
    )
    return mix(base, [255, 255, 255], 1 - smooth(0.01, 0.06, vein))
  },
  'custom-gas': gasGiant(
    [
      [0, '#6e6e6e'],
      [0.35, '#b0b0b0'],
      [0.55, '#ececec'],
      [0.75, '#a4a4a4'],
      [1, '#f4f4f4'],
    ],
    12,
    0.25,
    261,
  ),
}

/** Texture equirectangular RGBA (u = kinh độ, v = vĩ độ). Chạy trong Worker. */
export function generatePlanetTexture({ key, width, height }: TextureRequest): Uint8ClampedArray {
  const shader = SHADERS[key] ?? CUSTOM_SHADERS[key] ?? SHADERS.moon
  const data = new Uint8ClampedArray(width * height * 4)
  for (let j = 0; j < height; j++) {
    const lat = (0.5 - (j + 0.5) / height) * Math.PI
    const cl = Math.cos(lat)
    const y = Math.sin(lat)
    for (let i = 0; i < width; i++) {
      // Khớp UV của SphereGeometry: u = 0.5 ở hướng +X (kinh độ 0).
      const phi = ((i + 0.5) / width) * Math.PI * 2
      const [r, g, b] = shader(-Math.cos(phi) * cl, y, Math.sin(phi) * cl, lat)
      const o = (j * width + i) * 4
      data[o] = r
      data[o + 1] = g
      data[o + 2] = b
      data[o + 3] = 255
    }
  }
  return data
}

/** Vành Sao Thổ: hồ sơ theo bán kính (u = 0 mép trong → 1 mép ngoài), alpha = độ đục. */
export function generateRingTexture(width: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * 4)
  for (let i = 0; i < width; i++) {
    const u = i / (width - 1)
    // Vành C (mờ) · B (sáng, đục) · khe Cassini · A · khe Encke.
    let a = 0.25 + 0.15 * fbm3(u * 60, 0, 0, 101, 3)
    if (u > 0.23) a = 0.85 + 0.15 * fbm3(u * 80, 1, 0, 103, 3)
    if (u > 0.58 && u < 0.64) a = 0.08
    if (u >= 0.64) a = 0.6 + 0.15 * fbm3(u * 70, 2, 0, 107, 3)
    if (u > 0.9 && u < 0.915) a = 0.1
    const c = mix(hex('#8c7a5e'), hex('#e6d6b4'), clamp01(a))
    data.set([c[0], c[1], c[2], Math.round(clamp01(a) * 255)], i * 4)
  }
  return data
}
