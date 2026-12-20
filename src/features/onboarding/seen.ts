import { createSeenFlag } from '@/services/seenFlag'

/** Cờ "đã xem giới thiệu" trên thiết bị này. */
export const ONBOARDING_KEY = 'cosmos-onboarding'

const flag = createSeenFlag(ONBOARDING_KEY)

export const hasSeenOnboarding = flag.has
export const markOnboardingSeen = flag.mark
