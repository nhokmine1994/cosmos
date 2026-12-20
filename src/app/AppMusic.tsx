import { MusicButton, type MusicButtonPlacement } from '@/components/audio/MusicButton'
import { toggleMusic } from '@/features/audio'
import { useMusicStore } from '@/stores/useMusicStore'

/** Nút nhạc nền nối với trình phát. */
export function AppMusic({ placement }: { placement: MusicButtonPlacement }) {
  const on = useMusicStore((s) => s.enabled)
  return <MusicButton on={on} placement={placement} onToggle={toggleMusic} />
}
