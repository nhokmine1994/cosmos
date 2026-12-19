/** Cờ "đã xem giới thiệu" trên thiết bị này. Không nằm trong cài đặt hay file xuất. */
export const ONBOARDING_KEY = 'cosmos-onboarding'

/** Dự phòng khi trình duyệt chặn localStorage: chỉ nhớ trong lần mở này. */
let seenThisVisit = false

export function hasSeenOnboarding(): boolean {
  if (seenThisVisit) return true
  try {
    return localStorage.getItem(ONBOARDING_KEY) !== null
  } catch {
    return false
  }
}

export function markOnboardingSeen() {
  seenThisVisit = true
  try {
    localStorage.setItem(ONBOARDING_KEY, '1')
  } catch {
    // Bị chặn: lần mở sau hiện lại, không phải lỗi.
  }
}
