import type { CameraPose } from './cinematicPoses'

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
    title: 'Toàn cảnh Ngân Hà',
    caption: 'Đĩa xoắn ốc đường kính 100.000 năm ánh sáng với hơn 260.000 ngôi sao.',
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
    title: 'Mặt phẳng đĩa & dải bụi',
    caption: 'Nhìn ngang qua độ mỏng của thiên hà cùng các dải bụi vũ trụ che sáng.',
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
    title: 'Lõi thiên hà & Sagittarius A*',
    caption: 'Vùng trung tâm dày đặc sao già và lỗ đen siêu khối lượng của Milky Way.',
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
    title: 'Nhánh Orion & Tinh vân',
    caption: 'Vùng lân cận Mặt Trời với các tinh vân phát xạ và cụm sao trẻ.',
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
    title: 'Hệ Mặt Trời',
    caption: 'Tiến vào vùng ảnh hưởng của Mặt Trời cùng tám hành tinh quay theo quỹ đạo Kepler.',
    destination: { kind: 'system', bodyId: 'sun', distanceAu: 55 },
    dwellSeconds: 7,
    driftSpeed: 0.045,
  },
  {
    id: 'earth',
    title: 'Trái Đất & Khí quyển',
    caption: 'Hành tinh xanh với lớp khí quyển tán xạ và Mặt Trăng quay quanh.',
    destination: { kind: 'system', bodyId: 'earth' },
    dwellSeconds: 7,
    driftSpeed: 0.06,
  },
  {
    id: 'saturn',
    title: 'Sao Thổ & Hệ vành đai',
    caption: 'Hành tinh khí khổng lồ nổi bật với hệ thống vành băng và khe Cassini.',
    destination: { kind: 'system', bodyId: 'saturn' },
    dwellSeconds: 7,
    driftSpeed: 0.055,
  },
]

/** Chỉ số chặng kế tiếp / trước đó theo vòng tròn. */
export function wrapStopIndex(index: number, count = CINEMATIC_STOPS.length): number {
  return ((index % count) + count) % count
}
