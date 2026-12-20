export interface SeenFlag {
  has: () => boolean
  mark: () => void
}

/** Cờ "đã xem" trên thiết bị này (localStorage). Không nằm trong cài đặt hay file xuất. */
export function createSeenFlag(key: string): SeenFlag {
  /** Dự phòng khi trình duyệt chặn localStorage: chỉ nhớ trong lần mở này. */
  let seenThisVisit = false
  return {
    has: () => {
      if (seenThisVisit) return true
      try {
        return localStorage.getItem(key) !== null
      } catch {
        return false
      }
    },
    mark: () => {
      seenThisVisit = true
      try {
        localStorage.setItem(key, '1')
      } catch {
        // Bị chặn: lần mở sau hiện lại, không phải lỗi.
      }
    },
  }
}
