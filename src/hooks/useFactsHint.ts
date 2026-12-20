import { useEffect, useState } from 'react'
import { hasSeenFactsHint, markFactsHintSeen } from '@/features/facts'
import { useSessionStore } from '@/features/persistence'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useSurfaceStore } from '@/stores/useSurfaceStore'
import { useUiStore } from '@/stores/useUiStore'

/** Thời gian hiện gợi ý (ms). */
const HINT_MS = 9000

/**
 * Gợi ý ngắn cạnh nút kiến thức nhanh, một lần trên mỗi thiết bị. Chờ tới khi góc đó trống (không
 * có câu hỏi khôi phục, thông báo, bảng hay Inspector) để không che gì.
 * `introduced`: phần giới thiệu đang chỉ vào nút, nên không cần gợi ý nữa.
 */
export function useFactsHint(introduced: boolean): boolean {
  const [pending, setPending] = useState(() => !hasSeenFactsHint())
  const uiClear = useUiStore((s) => !s.factsOpen && s.openPanel === null && s.toasts.length === 0)
  const factsOpen = useUiStore((s) => s.factsOpen)
  const sessionReady = useSessionStore((s) => s.status === 'ready')
  const nothingSelected = useSelectionStore((s) => s.selectedId === null)
  const grounded = useSurfaceStore((s) => s.grounded)
  const visible = pending && !introduced && uiClear && sessionReady && nothingSelected && !grounded

  // Đã thấy gợi ý, đã được giới thiệu, hoặc đã tự mở bảng: lần sau không nhắc.
  useEffect(() => {
    if (visible || introduced || factsOpen) markFactsHintSeen()
  }, [visible, introduced, factsOpen])

  useEffect(() => {
    if (!visible) return
    const id = setTimeout(() => setPending(false), HINT_MS)
    return () => clearTimeout(id)
  }, [visible])

  return visible
}
