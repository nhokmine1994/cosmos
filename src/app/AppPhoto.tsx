import type { MusicButtonPlacement } from '@/components/audio/MusicButton'
import { PhotoButton } from '@/components/photo/PhotoButton'
import { PhotoFlash } from '@/components/photo/PhotoFlash'
import { useKeyLabel } from '@/hooks/useKeyLabel'
import { usePhotoStore } from '@/stores/usePhotoStore'
import { takePhoto } from './photo'

/** Nút chụp ảnh (`placement` null = đang ẩn giao diện, chỉ còn phím tắt) và nháy khi chụp. */
export function AppPhoto({ placement }: { placement: MusicButtonPlacement | null }) {
  const flash = usePhotoStore((s) => s.flash)
  const clear = usePhotoStore((s) => s.clear)
  const key = useKeyLabel()
  return (
    <>
      {placement && (
        <PhotoButton
          placement={placement}
          shortcut={key('photo')}
          onShoot={() => void takePhoto()}
        />
      )}
      <PhotoFlash shot={flash} onDone={clear} />
    </>
  )
}
