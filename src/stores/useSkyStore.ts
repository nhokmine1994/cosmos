import { create } from 'zustand'

/** Chỗ đứng ngắm trời. `mine` = vị trí người dùng: không hiện, không lưu toạ độ. */
export interface SkyPlace {
  lat: number
  lon: number
  kind: 'mine' | 'spot' | 'default'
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
  /** Đang ở chế độ ngắm trời. Không lưu: mở lại app là về cảnh cũ. */
  active: boolean
  place: SkyPlace
  readout: SkyReadout | null
  enter: (place: SkyPlace) => void
  leave: () => void
  setPlace: (place: SkyPlace) => void
  setReadout: (readout: SkyReadout) => void
}

/** Hà Nội: khi chưa biết người dùng ở đâu và cũng không đang ở gần mặt đất. */
export const DEFAULT_SKY_PLACE: SkyPlace = { lat: 21.028, lon: 105.852, kind: 'default' }

/** Chế độ ngắm trời từ mặt đất. Cố ý không `persist` (xem quy tắc vị trí ở useLocationStore). */
export const useSkyStore = create<SkyStoreState>()((set, get) => ({
  active: false,
  place: DEFAULT_SKY_PLACE,
  readout: null,

  enter: (place) => set({ active: true, place, readout: null }),
  leave: () => {
    if (get().active) set({ active: false, place: DEFAULT_SKY_PLACE, readout: null })
  },
  setPlace: (place) => set({ place, readout: null }),
  setReadout: (readout) => set({ readout }),
}))

/** Đọc nhanh ngoài React (vòng lặp frame, phím tắt). */
export const isSkyActive = () => useSkyStore.getState().active
