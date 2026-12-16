import {
  BufferAttribute,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  RingGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
  AdditiveBlending,
  type BufferGeometry,
  type ShaderMaterial,
  type Texture,
} from 'three'
import { equatorialToScene, raDecToScene } from '../ephemeris/frames'
import type { SystemBody } from '../model/solarSystem'
import { createAtmosphereMaterial } from './atmosphere'

/** Vật thể three.js của một thiên thể. `group` mang vị trí, `tilt` mang hướng trục, `spin` tự quay. */
export interface BodyObjects {
  group: Group
  tilt: Group
  spin: Mesh
  material: MeshStandardMaterial | MeshBasicMaterial
  /** Khoá texture (null = không dùng texture riêng). */
  textureKey: string | null
  atmosphere?: Mesh<BufferGeometry, ShaderMaterial>
  rings?: Mesh<RingGeometry, MeshBasicMaterial>
  glow?: Sprite
}

const EQ_NORTH = raDecToScene(0, 90)
const VERNAL = equatorialToScene([1, 0, 0])

/**
 * Hướng trục: trục Y cục bộ = cực Bắc; X cục bộ = nút lên của xích đạo thiên thể trên xích đạo
 * trời (kinh tuyến gốc IAU khi W = 0).
 */
export function poleQuaternion(pole: readonly number[]): Quaternion {
  const y = new Vector3(...pole).normalize()
  let x = new Vector3(...EQ_NORTH).cross(y)
  if (x.lengthSq() < 1e-10) x = new Vector3(...VERNAL)
  x.normalize()
  const z = new Vector3().crossVectors(x, y).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
}

/** Quầng sáng sao: gradient tròn vẽ bằng canvas (128 px). `neutral` = trắng (tô theo màu sao). */
function glowTexture(neutral = false): CanvasTexture {
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  const stops: [number, string][] = neutral
    ? [
        [0, 'rgba(255,255,255,1)'],
        [0.15, 'rgba(255,255,255,0.55)'],
        [0.45, 'rgba(255,255,255,0.12)'],
        [1, 'rgba(255,255,255,0)'],
      ]
    : [
        [0, 'rgba(255,240,210,1)'],
        [0.15, 'rgba(255,214,150,0.55)'],
        [0.45, 'rgba(255,170,90,0.12)'],
        [1, 'rgba(255,150,60,0)'],
      ]
  for (const [at, color] of stops) g.addColorStop(at, color)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/** Vành: RingGeometry (mặt XY) xoay về mặt phẳng xích đạo (XZ cục bộ), UV.x = bán kính chuẩn hoá. */
function ringGeometry(inner: number, outer: number): RingGeometry {
  const g = new RingGeometry(inner, outer, 160, 1)
  const pos = g.attributes.position as BufferAttribute
  const uv = g.attributes.uv as BufferAttribute
  for (let k = 0; k < pos.count; k++) {
    const r = Math.hypot(pos.getX(k), pos.getY(k))
    uv.setXY(k, (r - inner) / (outer - inner), 0.5)
  }
  g.rotateX(-Math.PI / 2)
  return g
}

export function createBodyObjects(
  body: SystemBody,
  sphere: BufferGeometry,
  placeholder: Texture,
): BodyObjects {
  const group = new Group()
  group.name = body.id
  const tilt = new Group()
  tilt.quaternion.copy(poleQuaternion(body.pole))
  group.add(tilt)

  const created = body.created
  if (body.kind === 'sun') {
    // Màu > 1 và không tone map → vượt ngưỡng bloom, Mặt Trời toả sáng.
    const base = created
      ? new Color(created.tint).lerp(new Color('#ffffff'), 0.25)
      : new Color(1, 0.86, 0.6)
    const material = new MeshBasicMaterial({ color: base.multiplyScalar(2.2) })
    material.toneMapped = false
    const spin = new Mesh(sphere, material)
    tilt.add(spin)
    const glow = new Sprite(
      new SpriteMaterial({
        map: glowTexture(!!created),
        color: created ? new Color(created.tint) : 0xffffff,
        blending: AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: false,
        transparent: true,
        toneMapped: false,
      }),
    )
    glow.renderOrder = 2
    group.add(glow)
    return { group, tilt, spin, material, textureKey: null, glow }
  }

  const textureKey = body.planet?.texture ?? 'moon'
  const material = new MeshStandardMaterial({
    map: placeholder,
    roughness: 1,
    metalness: 0,
    // Vệ tinh dùng chung texture đá, tô theo màu riêng; hành tinh tự tạo: texture xám tô màu.
    color:
      body.kind === 'moon'
        ? new Color(body.color).lerp(new Color('#ffffff'), 0.35)
        : created
          ? new Color(created.tint)
          : 0xffffff,
  })
  const spin = new Mesh(sphere, material)
  tilt.add(spin)
  const objects: BodyObjects = { group, tilt, spin, material, textureKey }

  if (body.planet?.atmosphere) {
    const atmosphere = new Mesh(sphere, createAtmosphereMaterial(created?.atmosphereColor))
    atmosphere.renderOrder = 1
    tilt.add(atmosphere)
    objects.atmosphere = atmosphere
  }
  const rings = body.planet?.rings
  if (rings) {
    const r = body.planet!.radiusKm
    const mesh = new Mesh(
      ringGeometry(rings.innerKm / r, rings.outerKm / r),
      new MeshBasicMaterial({
        map: placeholder,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
        color: created
          ? new Color(created.tint).lerp(new Color('#ffffff'), 0.4).multiplyScalar(0.9)
          : new Color(0.85, 0.85, 0.85),
      }),
    )
    mesh.renderOrder = 1
    tilt.add(mesh)
    objects.rings = mesh
  }
  return objects
}
