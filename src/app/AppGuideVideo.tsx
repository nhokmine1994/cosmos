import { useEffect } from 'react'
import { GuideVideoDialog } from '@/components/video/GuideVideoDialog'
import { holdMusic } from '@/features/audio'
import { getLang } from '@/i18n'
import { useUiStore } from '@/stores/useUiStore'

/** Video hướng dẫn: nhạc nền tạm dừng trong lúc trình phát mở. */
export function AppGuideVideo() {
  const setOpen = useUiStore((s) => s.setGuideVideoOpen)
  useEffect(() => holdMusic(), [])
  return <GuideVideoDialog initialLang={getLang()} onClose={() => setOpen(false)} />
}
