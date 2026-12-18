import type { CameraPose } from './cinematicPoses'
import { t } from '@/i18n'

/** Một chặng dừng trong hành trình tự động Cinematic Mode. */
export interface CinematicStop {
  id: string
  title: string
  caption: string
  destination:
    | { kind: 'galaxy'; pose: CameraPose; flightSeconds: number }
    | { kind: 'system'; bodyId: string; distanceAu?: number }
  /** Thời gian dừng và trôi nhẹ tại điểm (giây). */
  dwellSeconds: number
  /** Tốc độ xoay chậm quanh điểm trong lúc dừng (rad/s). */
  driftSpeed: number
}

/**
 * Hành trình khám phá tự động xuyên suốt thiên hà và Hệ Mặt Trời (spec §6.4).
 * Dữ liệu thuần, không phụ thuộc React hay three.js.
 */
export const CINEMATIC_STOPS: readonly CinematicStop[] = [
  {
    id: 'overview',
    get title() {
      return t('Toàn cảnh Ngân Hà', 'Milky Way overview')
    },
    get caption() {
      return t(
        'Đĩa xoắn ốc đường kính 100.000 năm ánh sáng với hơn 260.000 ngôi sao.',
        'A spiral disc 100,000 light-years across with more than 260,000 stars.',
      )
    },
    destination: {
      kind: 'galaxy',
      pose: { position: [0, 420, 640], target: [0, 0, 0] },
      flightSeconds: 3.4,
    },
    dwellSeconds: 7,
    driftSpeed: 0.045,
  },
  {
    id: 'edge-on',
    get title() {
      return t('Mặt phẳng đĩa & dải bụi', 'Disc plane & dust lanes')
    },
    get caption() {
      return t(
        'Nhìn ngang qua độ mỏng của thiên hà cùng các dải bụi vũ trụ che sáng.',
        'An edge-on look at how thin the galaxy is, with dust lanes dimming the light.',
      )
    },
    destination: {
      kind: 'galaxy',
      pose: { position: [0, 24, 610], target: [0, 0, 0] },
      flightSeconds: 3.8,
    },
    dwellSeconds: 6.5,
    driftSpeed: 0.035,
  },
  {
    id: 'core',
    get title() {
      return t('Lõi thiên hà & Sagittarius A*', 'Galactic core & Sagittarius A*')
    },
    get caption() {
      return t(
        'Vùng trung tâm dày đặc sao già và lỗ đen siêu khối lượng của Milky Way.',
        "The crowded centre of old stars and the Milky Way's supermassive black hole.",
      )
    },
    destination: {
      kind: 'galaxy',
      pose: { position: [38, 22, 72], target: [0, 0, 0] },
      flightSeconds: 4.0,
    },
    dwellSeconds: 7,
    driftSpeed: 0.05,
  },
  {
    id: 'orion',
    get title() {
      return t('Nhánh Orion & Tinh vân', 'Orion Spur & nebulae')
    },
    get caption() {
      return t(
        'Vùng lân cận Mặt Trời với các tinh vân phát xạ và cụm sao trẻ.',
        "The Sun's neighbourhood with emission nebulae and young star clusters.",
      )
    },
    destination: {
      kind: 'galaxy',
      pose: { position: [-42, 34, 295], target: [-6, 0, 266] },
      flightSeconds: 3.8,
    },
    dwellSeconds: 6.5,
    driftSpeed: 0.04,
  },
  {
    id: 'solar-system',
    get title() {
      return t('Hệ Mặt Trời', 'Solar System')
    },
    get caption() {
      return t(
        'Tiến vào vùng ảnh hưởng của Mặt Trời cùng tám hành tinh quay theo quỹ đạo Kepler.',
        "Into the Sun's domain, with eight planets on Kepler orbits.",
      )
    },
    destination: { kind: 'system', bodyId: 'sun', distanceAu: 55 },
    dwellSeconds: 7,
    driftSpeed: 0.045,
  },
  {
    id: 'earth',
    get title() {
      return t('Trái Đất & Khí quyển', 'Earth & atmosphere')
    },
    get caption() {
      return t(
        'Hành tinh xanh với lớp khí quyển tán xạ và Mặt Trăng quay quanh.',
        'The blue planet with its scattering atmosphere and the orbiting Moon.',
      )
    },
    destination: { kind: 'system', bodyId: 'earth' },
    dwellSeconds: 7,
    driftSpeed: 0.06,
  },
  {
    id: 'saturn',
    get title() {
      return t('Sao Thổ & Hệ vành đai', 'Saturn & its rings')
    },
    get caption() {
      return t(
        'Hành tinh khí khổng lồ nổi bật với hệ thống vành băng và khe Cassini.',
        'The gas giant famous for its icy rings and the Cassini Division.',
      )
    },
    destination: { kind: 'system', bodyId: 'saturn' },
    dwellSeconds: 7,
    driftSpeed: 0.055,
  },
]

/** Chỉ số chặng kế tiếp / trước đó theo vòng tròn. */
export function wrapStopIndex(index: number, count = CINEMATIC_STOPS.length): number {
  return ((index % count) + count) % count
}
