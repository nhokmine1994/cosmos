import { currentPhotoSource } from '@/engine/capture'
import { playShutterSound } from '@/features/audio'
import { IMAGERY_CREDIT } from '@/features/earth-surface'
import { composePhoto, photoFileName, savePhoto, toPng } from '@/features/photo'
import { t } from '@/i18n'
import { usePhotoStore } from '@/stores/usePhotoStore'
import { isSkyActive } from '@/stores/useSkyStore'
import { useSurfaceStore } from '@/stores/useSurfaceStore'
import { useUiStore } from '@/stores/useUiStore'

/** Đang nén hoặc bảng chia sẻ đang mở: bấm thêm không chụp chồng. */
let busy = false

/** Chụp đúng khung cảnh đang nhìn (không có giao diện) và lưu vào máy. */
export async function takePhoto() {
  const source = currentPhotoSource()
  if (busy || !source) return
  busy = true
  try {
    playShutterSound()
    const name = photoFileName()
    // Hộp cát phủ lên cảnh 3D, ngắm trời thì không vẽ ảnh vệ tinh, nên không có ảnh vệ tinh trong hình.
    const satellite =
      useSurfaceStore.getState().showsImagery &&
      !isSkyActive() &&
      useUiStore.getState().openPanel !== 'sandbox'
    const photo = source((canvas) => composePhoto(canvas, satellite ? IMAGERY_CREDIT : null))
    usePhotoStore.getState().fire()
    const file = new File([await toPng(photo)], name, { type: 'image/png' })
    await savePhoto(file, window.matchMedia('(pointer: coarse)').matches)
  } catch (e) {
    console.warn('Photo failed', e)
    useUiStore
      .getState()
      .notify(
        t('Chưa chụp được ảnh. Hãy thử lại.', 'Could not take the photo. Please try again.'),
        'photo',
      )
  } finally {
    busy = false
  }
}
