import { create } from 'zustand'

interface PhotoState {
  /** Số lần chụp; đổi = vừa chụp thêm một ảnh. 0 = không có nháy nào đang chạy. */
  flash: number
  fire: () => void
  clear: () => void
}

let shots = 0

/** Nháy màn hình khi chụp ảnh (không lưu). */
export const usePhotoStore = create<PhotoState>()((set) => ({
  flash: 0,
  fire: () => set({ flash: ++shots }),
  clear: () => set({ flash: 0 }),
}))
