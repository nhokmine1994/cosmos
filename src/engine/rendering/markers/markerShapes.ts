/** Hình dạng marker trong shader (khớp `marker.frag.glsl`). */
export const MARKER_SHAPE = {
  star: 0,
  /** Tinh vân: đĩa mờ + vành. */
  nebula: 1,
  'black-hole': 2,
  /** Hành tinh / vệ tinh: chấm đặc + viền. */
  planet: 5,
  /** Vòng chọn quanh đối tượng đang chọn. */
  selection: 3,
  /** Vòng mờ khi rê chuột. */
  hover: 4,
} as const
