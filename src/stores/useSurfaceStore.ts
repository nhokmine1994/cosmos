import { create } from 'zustand'

/** Trạng thái tải bề mặt Trái Đất mà giao diện cần. */
export interface SurfaceStatus {
  /** Đang hiện ảnh vệ tinh → phải ghi nguồn trên cảnh. */
  showsImagery: boolean
  /** Máy chủ ảnh / địa hình không trả lời: đang dùng texture có sẵn. */
  offline: boolean
  loading: boolean
}

interface SurfaceState extends SurfaceStatus {
  /** Camera mặt đất đang cầm lái. */
  grounded: boolean
  lat: number
  lon: number
  /** Độ cao camera so với mực nước biển (km). */
  altitudeKm: number
  heading: number
  tilt: number
  setGrounded: (grounded: boolean) => void
  /** Gọi mỗi frame; chỉ ghi vào store vài lần mỗi giây. */
  report: (
    view: { lat: number; lon: number; heading: number; tilt: number },
    altitude: number,
  ) => void
  setStatus: (s: { showsImagery: boolean; offline: boolean; inFlight: number }) => void
}

const REPORT_INTERVAL_MS = 150
const EARTH_KM = 6371
let lastReport = 0

/** Cầu nối từ camera / lớp hiển thị mặt đất sang giao diện (không lưu). */
export const useSurfaceStore = create<SurfaceState>()((set, get) => ({
  grounded: false,
  lat: 0,
  lon: 0,
  altitudeKm: 0,
  heading: 0,
  tilt: 0,
  showsImagery: false,
  offline: false,
  loading: false,

  setGrounded: (grounded) => {
    if (get().grounded !== grounded) set({ grounded })
  },
  report: ({ lat, lon, heading, tilt }, altitude) => {
    const now = performance.now()
    if (now - lastReport < REPORT_INTERVAL_MS) return
    lastReport = now
    set({ lat, lon, heading, tilt, altitudeKm: altitude * EARTH_KM })
  },
  setStatus: ({ showsImagery, offline, inFlight }) => {
    const s = get()
    const loading = inFlight > 0
    if (s.showsImagery === showsImagery && s.offline === offline && s.loading === loading) return
    set({ showsImagery, offline, loading })
  },
}))
