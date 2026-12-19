import { create } from 'zustand'

interface OnboardingState {
  /** Đang chạy phần giới thiệu. */
  active: boolean
  /** Chặng hiện tại (chỉ số trong ONBOARDING_STEPS). */
  step: number
  set: (patch: { active?: boolean; step?: number }) => void
}

/** Trạng thái phần giới thiệu (không lưu; cờ "đã xem" nằm ở features/onboarding/seen.ts). */
export const useOnboardingStore = create<OnboardingState>()((set) => ({
  active: false,
  step: 0,
  set: (patch) => set(patch),
}))
