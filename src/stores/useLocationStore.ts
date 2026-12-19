import { create } from 'zustand'

export interface MyLocation {
  lat: number
  lon: number
  /** Sai số trình duyệt báo (m). */
  accuracyM: number
}

interface LocationState {
  /** Đang chờ trình duyệt trả lời. */
  locating: boolean
  /**
   * Vị trí người dùng: CHỈ trong bộ nhớ của tab này. Không persist, không ghi log, không đưa vào
   * phiên / file xuất (xem `privacyView`). Giữ lại sau khi xoá dấu để tiếp tục che góc nhìn ở đó.
   */
  location: MyLocation | null
  /** Hiện dấu trên Trái Đất. */
  marked: boolean
  setLocating: (locating: boolean) => void
  setLocation: (location: MyLocation) => void
  clearMark: () => void
}

/** Cố ý không dùng `persist`: đóng hoặc tải lại trang là quên vị trí. */
export const useLocationStore = create<LocationState>()((set) => ({
  locating: false,
  location: null,
  marked: false,
  setLocating: (locating) => set({ locating }),
  setLocation: (location) => set({ location, marked: true, locating: false }),
  clearMark: () => set({ marked: false }),
}))
