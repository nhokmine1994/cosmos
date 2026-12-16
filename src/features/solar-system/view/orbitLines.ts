import { BufferAttribute, BufferGeometry, Color, LineBasicMaterial, LineLoop } from 'three'
import { eclipticToScene } from '../ephemeris/frames'
import { orbitPathEcliptic } from '../ephemeris/kepler'
import { moonOffset } from '../model/moons'
import { moonDisplayFactor, type SystemBody } from '../model/solarSystem'

const PLANET_SEGMENTS = 256
const MOON_SEGMENTS = 96

/** Đường quỹ đạo: LineLoop mờ màu thiên thể, có depth (hành tinh che được). */
export function createOrbitLine(body: SystemBody): LineLoop<BufferGeometry, LineBasicMaterial> {
  const n = body.kind === 'planet' ? PLANET_SEGMENTS : MOON_SEGMENTS
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3))
  const m = new LineBasicMaterial({
    color: orbitColor(body, new Color()),
    transparent: true,
    opacity: body.kind === 'planet' ? 0.38 : 0.3,
    depthWrite: false,
  })
  const line = new LineLoop(g, m)
  line.frustumCulled = false
  return line
}

const ORBIT_BLUE = new Color('#9fb7d9')
const orbitColor = (body: SystemBody, out: Color) => out.set(body.color).lerp(ORBIT_BLUE, 0.5)

/** Đổi màu đường quỹ đạo theo màu thiên thể (tại chỗ). */
export function setOrbitLineColor(line: LineLoop, body: SystemBody) {
  orbitColor(body, (line.material as LineBasicMaterial).color)
}

/** Elip quỹ đạo hành tinh (quanh Mặt Trời, trục cảnh, AU) theo phần tử tại T. */
export function updatePlanetOrbit(line: LineLoop, body: SystemBody, T: number) {
  const pts = orbitPathEcliptic(body.planet!.orbit, T, PLANET_SEGMENTS)
  const attr = line.geometry.attributes.position as BufferAttribute
  for (let k = 0; k < PLANET_SEGMENTS; k++) {
    const p = eclipticToScene([pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]])
    attr.setXYZ(k, p[0], p[1], p[2])
  }
  attr.needsUpdate = true
}

/**
 * Quỹ đạo vệ tinh quanh hành tinh mẹ (tương đối, AU) trong một chu kỳ quanh ngày `d`,
 * cùng phép nén khoảng cách với vị trí hiển thị → đường đi qua đúng vệ tinh.
 */
export function updateMoonOrbit(
  line: LineLoop,
  body: SystemBody,
  parent: SystemBody,
  d: number,
  exaggeration: number,
) {
  const orbit = body.moon!.orbit
  const period = 360 / Math.abs(orbit.ratePerDay)
  const pole = parent.pole
  const attr = line.geometry.attributes.position as BufferAttribute
  for (let k = 0; k < MOON_SEGMENTS; k++) {
    const off = moonOffset(orbit, d + (k / MOON_SEGMENTS) * period, pole)
    const r = moonDisplayFactor(body, parent, Math.hypot(off[0], off[1], off[2]), exaggeration)
    attr.setXYZ(k, off[0] * r, off[1] * r, off[2] * r)
  }
  attr.needsUpdate = true
}
