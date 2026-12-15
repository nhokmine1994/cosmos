import type { Vector3Tuple } from 'three'
import type { CameraPose } from './cinematicPoses'

/** Ease in-out bậc ba: khởi động và dừng êm. */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

interface Spherical {
  radius: number
  /** Góc phương vị quanh trục Y (atan2(x, z)). */
  theta: number
  /** Góc từ trục +Y. */
  phi: number
}

function toSpherical(position: Vector3Tuple, target: Vector3Tuple): Spherical {
  const x = position[0] - target[0]
  const y = position[1] - target[1]
  const z = position[2] - target[2]
  const radius = Math.max(Math.hypot(x, y, z), 1e-6)
  return {
    radius,
    theta: Math.atan2(x, z),
    phi: Math.acos(Math.min(1, Math.max(-1, y / radius))),
  }
}

/** Đường ngắn nhất từ góc a tới góc b. */
function shortestDelta(a: number, b: number): number {
  const d = (((b - a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)
  return d - Math.PI
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Chuyến bay camera giữa hai tư thế, logic thuần (không three.js, không React).
 * Vị trí nội suy trong toạ độ cầu quanh điểm nhìn: khoảng cách theo log (zoom đều mắt),
 * góc theo đường ngắn nhất, điểm nhìn tuyến tính. Không xuyên qua tâm như nội suy thẳng.
 */
export class CameraFlight {
  readonly to: CameraPose
  private readonly from: CameraPose
  private readonly a: Spherical
  private readonly b: Spherical
  private readonly dTheta: number
  private readonly duration: number
  private readonly ease: (t: number) => number
  private elapsed = 0

  constructor(from: CameraPose, to: CameraPose, duration: number, ease = easeInOutCubic) {
    this.from = from
    this.to = to
    this.duration = Math.max(0, duration)
    this.ease = ease
    this.a = toSpherical(from.position, from.target)
    this.b = toSpherical(to.position, to.target)
    this.dTheta = shortestDelta(this.a.theta, this.b.theta)
  }

  get done(): boolean {
    return this.elapsed >= this.duration
  }

  /** Tiến `dt` giây, trả về tư thế hiện tại. */
  step(dt: number): CameraPose {
    this.elapsed = Math.min(this.duration, this.elapsed + Math.max(0, dt))
    return this.sample(this.duration === 0 ? 1 : this.elapsed / this.duration)
  }

  /** Tư thế tại tiến độ `progress` (0–1, trước khi ease). */
  sample(progress: number): CameraPose {
    const t = this.ease(Math.min(1, Math.max(0, progress)))
    if (t >= 1) return this.to
    const target: Vector3Tuple = [
      lerp(this.from.target[0], this.to.target[0], t),
      lerp(this.from.target[1], this.to.target[1], t),
      lerp(this.from.target[2], this.to.target[2], t),
    ]
    const radius = Math.exp(lerp(Math.log(this.a.radius), Math.log(this.b.radius), t))
    const theta = this.a.theta + this.dTheta * t
    const phi = lerp(this.a.phi, this.b.phi, t)
    const s = Math.sin(phi)
    return {
      position: [
        target[0] + radius * s * Math.sin(theta),
        target[1] + radius * Math.cos(phi),
        target[2] + radius * s * Math.cos(theta),
      ],
      target,
    }
  }
}
