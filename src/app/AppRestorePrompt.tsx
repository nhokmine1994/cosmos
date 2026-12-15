import { RestorePrompt } from '@/components/overlays/RestorePrompt'
import { useSessionStore } from '@/features/persistence'
import { relativeTime } from './relativeTime'
import { describeView } from './viewDescription'

/** Hỏi khôi phục khi có phiên trước; autosave chờ tới khi người dùng chọn. */
export function AppRestorePrompt() {
  const previous = useSessionStore((s) => (s.status === 'ask' ? s.previous : null))
  const restore = useSessionStore((s) => s.restore)
  const dismiss = useSessionStore((s) => s.dismiss)
  if (!previous) return null
  return (
    <RestorePrompt
      where={describeView(previous.camera, previous.simTimeMs)}
      when={relativeTime(previous.savedAt)}
      onRestore={restore}
      onDismiss={dismiss}
    />
  )
}
