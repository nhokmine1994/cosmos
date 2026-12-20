import { createSeenFlag } from '@/services/seenFlag'

/** Cờ "đã được chỉ nút ?": qua phần giới thiệu, qua gợi ý ngắn, hoặc đã tự bấm nút. */
export const FACTS_HINT_KEY = 'cosmos-facts-hint'

const flag = createSeenFlag(FACTS_HINT_KEY)

export const hasSeenFactsHint = flag.has
export const markFactsHintSeen = flag.mark
