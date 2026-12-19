import { Quaternion, Vector3 } from 'three'
import type { GroundHeight } from './SurfaceCameraModel'

/**
 * Hai thang đo của camera:
 * - galaxy: đơn vị cảnh = 100 năm ánh sáng (camera của canvas);
 * - system: AU, gốc = Mặt Trời, floating origin (camera Hệ Mặt Trời luôn ở gốc khi vẽ).
 * Chuyển thang khi camera vào/ra khỏi vùng quanh Mặt Trời (có trễ để không chập chờn).
 */
export const AU_PER_LY = 63_241.077
/** 1 AU tính theo đơn vị cảnh thiên hà. */
export const UNITS_PER_AU = 1 / (AU_PER_LY * 100)
/** Vào Hệ Mặt Trời khi camera cách Mặt Trời dưới 0,5 năm ánh sáng. */
export const SYSTEM_ENTER_UNITS = 0.005
/** Ra khi xa hơn 0,6 năm ánh sáng (trễ 20%). */
export const SYSTEM_EXIT_AU = (0.006 / UNITS_PER_AU) as number

/** Thiên thể có bề mặt xuống sát được (Trái Đất): hướng quay hiện tại và độ cao địa hình. */
export interface SurfaceBody {
  /** Hệ gắn với thiên thể → trục cảnh (trục nghiêng + tự quay). */
  frame: (out: Quaternion) => void
  heightAt: GroundHeight
}

/** Hệ Mặt Trời cung cấp cho camera: vị trí / bán kính hiển thị (AU) của thiên thể. */
export interface SystemNavigator {
  bodyPosition: (id: string, out: Vector3) => boolean
  bodyRadius: (id: string) => number
  /** Khoảng cách nhìn khi Focus (AU), vd. 4 lần bán kính hiển thị. */
  focusDistance: (id: string) => number
  /** Bề mặt xuống sát được của thiên thể; null = chỉ quay quanh như thường. */
  surface: (id: string) => SurfaceBody | null
  /** Sao chủ của hệ đang dựng (vị trí / bán kính ở trên chỉ có cho thiên thể của hệ này). */
  hostId: () => string
}

let navigator: SystemNavigator | null = null

export function registerSystemNavigator(nav: SystemNavigator | null) {
  navigator = nav
}

export function getSystemNavigator(): SystemNavigator | null {
  return navigator
}

/**
 * Danh bạ hệ sao: mọi sao chủ có cảnh hệ (Mặt Trời + sao tự tạo) và sao chủ của từng thiên thể.
 * App đăng ký; camera dùng để vào hệ gần nhất và bay chéo giữa các hệ.
 */
export interface SystemDirectory {
  /** Vị trí sao chủ trong cảnh thiên hà (đv cảnh); null = không có. */
  hostPosition: (hostId: string, out: Vector3) => boolean
  /** Sao chủ gần `position` nhất trong bán kính `radius` (đv cảnh). */
  nearestHost: (position: Vector3, radius: number) => string | null
  /** Sao chủ của một thiên thể trong hệ; null = không thuộc hệ nào. */
  hostOf: (bodyId: string) => string | null
}

let directory: SystemDirectory | null = null

export function registerSystemDirectory(d: SystemDirectory | null) {
  directory = d
}

export function getSystemDirectory(): SystemDirectory | null {
  return directory
}

/**
 * Tư thế camera Hệ Mặt Trời (AU, float64 trong JS) do CameraRig ghi mỗi frame, cảnh hệ đọc để
 * đặt vật thể tương đối với camera. `blend` 0 → 1: mức hiện của cảnh hệ (mờ dần khi chuyển thang).
 */
export const systemViewpoint = {
  active: false,
  /** Sao chủ của hệ đang vào ('sun' hoặc id sao tự tạo). */
  host: 'sun',
  blend: 0,
  position: new Vector3(),
  quaternion: new Quaternion(),
  /**
   * Thiên thể đang che một mảng trời lớn (Trái Đất khi ở gần): hướng tới tâm và cos bán kính góc.
   * cos = 2 → không có. Nhãn / marker thiên hà nằm trong vùng này phải ẩn.
   */
  shadeDirection: new Vector3(0, 0, -1),
  shadeCos: 2,
}

/** Hướng `d` (đã chuẩn hoá, trục cảnh) có bị thiên thể ở gần che không. */
export function isBehindNearBody(d: Vector3): boolean {
  return systemViewpoint.active && d.dot(systemViewpoint.shadeDirection) > systemViewpoint.shadeCos
}
