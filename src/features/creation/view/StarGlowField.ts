import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  Group,
  PerspectiveCamera,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Camera,
} from 'three'
import type { CreatedStar } from '@/types/creation'

const _v = new Vector3()

function glowTexture(): CanvasTexture {
  const size = 64
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.2, 'rgba(255,255,255,0.5)')
  g.addColorStop(0.5, 'rgba(255,255,255,0.1)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/**
 * Điểm sáng của sao tự tạo ở thang thiên hà (không React): một sprite cộng sáng mỗi sao, vượt
 * ngưỡng bloom; kích thước theo quầng và độ sáng, nhỏ và mờ dần khi ở xa.
 */
export class StarGlowField {
  readonly group = new Group()
  private readonly texture = glowTexture()
  private sprites: { sprite: Sprite; star: CreatedStar }[] = []

  setStars(stars: readonly CreatedStar[]) {
    for (const { sprite } of this.sprites) {
      this.group.remove(sprite)
      sprite.material.dispose()
    }
    this.sprites = stars.map((star) => {
      const sprite = new Sprite(
        new SpriteMaterial({
          map: this.texture,
          color: new Color(star.color).multiplyScalar(1.6),
          blending: AdditiveBlending,
          depthWrite: false,
          sizeAttenuation: false,
          transparent: true,
          toneMapped: false,
        }),
      )
      sprite.position.set(...star.position)
      this.group.add(sprite)
      return { sprite, star }
    })
  }

  update(camera: Camera, heightPx: number, hiddenId: string | null, visible: boolean) {
    const fov = camera instanceof PerspectiveCamera ? camera.fov : 60
    const k = (2 * Math.tan((fov * Math.PI) / 360)) / heightPx
    for (const { sprite, star } of this.sprites) {
      sprite.visible = visible && star.id !== hiddenId
      if (!sprite.visible) continue
      const dist = _v.set(...star.position).distanceTo(camera.position)
      // Gần (< ~500 ly) sáng rõ; xa thì nhỏ và mờ như các sao khác.
      const near = 1 / (1 + dist / 5)
      const lum = Math.min(1.6, Math.max(0.7, 1 + Math.log10(star.luminosity) * 0.15))
      const px = (6 + 22 * star.glow) * lum * (0.45 + 0.55 * near)
      sprite.scale.setScalar(px * k)
      sprite.material.opacity = 0.35 + 0.65 * near
    }
  }

  dispose() {
    this.setStars([])
    this.texture.dispose()
  }
}
