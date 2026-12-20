import { create } from 'zustand'

/** Chỗ đứng nhìn trời (độ). */
export interface SkyPlace {
  lat: number
  lon: number
}

/** Số liệu cho giao diện, ghi vài lần mỗi giây. */
export interface SkyReadout {
  /** Hướng đang nhìn (độ): phương vị 0 = Bắc, 90 = Đông; độ cao trên chân trời. */
  az: number
  alt: number
  sunAlt: number
  moonAlt: number
  moonAz: number
  moonFraction: number
  moonWaxing: boolean
}

interface SkyStoreState {
  /** Camera mặt đất đang ngửa lên khỏi đường chân trời. */
  active: boolean
  /** Bầu trời đã hiện hẳn: không cần vẽ thiên hà và Hệ Mặt Trời phía sau. */
  covered: boolean
  /** Đã ngửa lên ít nhất một lần từ khi mở app (thôi nhắc cách làm). */
  visited: boolean
  place: SkyPlace
  readout: SkyReadout | null
  enter: (place: SkyPlace) => void
  leave: () => void
  setPlace: (place: SkyPlace) => void
  setCovered: (covered: boolean) => void
  setReadout: (readout: SkyReadout) => void
}

/** Camera mặt đất ghi, giao diện đọc. Cố ý không `persist` (xem quy tắc vị trí ở useLocationStore). */
export const useSkyStore = create<SkyStoreState>()((set, get) => ({
  active: false,
  covered: false,
  visited: false,
  place: { lat: 0, lon: 0 },
  readout: null,

  enter: (place) => set({ active: true, visited: true, place, readout: null }),
  leave: () => {
    if (get().active) set({ active: false, place: { lat: 0, lon: 0 }, readout: null })
  },
  setPlace: (place) => set({ place, readout: null }),
  setCovered: (covered) => {
    if (get().covered !== covered) set({ covered })
  },
  setReadout: (readout) => set({ readout }),
}))

/** Đọc nhanh ngoài React (vòng lặp frame, phím tắt). */
export const isSkyActive = () => useSkyStore.getState().active
