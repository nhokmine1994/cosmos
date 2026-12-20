import { t } from '@/i18n'

interface PhotoFlashProps {
  /** Đổi số = nháy lại; 0 = không nháy. */
  shot: number
  onDone: () => void
}

/** Nháy trắng nhẹ một lần khi vừa chụp; không nhận chạm. */
export function PhotoFlash({ shot, onDone }: PhotoFlashProps) {
  return (
    <>
      <p role="status" className="sr-only">
        {shot > 0 && t('Đã chụp ảnh', 'Photo taken')}
      </p>
      {shot > 0 && (
        <div
          key={shot}
          aria-hidden
          data-photo-flash
          onAnimationEnd={onDone}
          className="cosmos-flash pointer-events-none fixed inset-0 z-[60] bg-white"
        />
      )}
    </>
  )
}
