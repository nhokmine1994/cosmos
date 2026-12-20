import { useEffect, useRef, useState } from 'react'
import { LANGS, t, type Lang } from '@/i18n'
import { GUIDE_POSTER, GUIDE_VIDEOS } from './guideVideos'

interface GuideVideoDialogProps {
  /** Bản mở đầu: theo ngôn ngữ giao diện. */
  initialLang: Lang
  onClose: () => void
}

const FOCUS = 'focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none'
const LANG_NAMES: Record<Lang, string> = { vi: 'Tiếng Việt', en: 'English' }

/**
 * Trình phát video hướng dẫn. Dùng `<dialog>` gốc của trình duyệt: nổi trên mọi lớp (kể cả khi app
 * đang toàn màn hình), giữ focus bên trong, ESC để đóng. Video chỉ tải khi bấm nút phát.
 */
export function GuideVideoDialog({ initialLang, onClose }: GuideVideoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [lang, setLang] = useState(initialLang)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog?.open) dialog?.showModal()
    // Phím bấm trong trình phát (cách, mũi tên, M…) không được điều khiển camera hay bảng phía sau
    // (các phím tắt đó nghe ở window). Chặn ở document để nút điều khiển của video vẫn nhận phím trước.
    const keepKeys = (e: KeyboardEvent) => e.stopPropagation()
    document.addEventListener('keydown', keepKeys)
    return () => document.removeEventListener('keydown', keepKeys)
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="guide-video-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="phone-l:[--bars:3.75rem] m-auto max-h-none w-[min(60rem,calc(100vw-1rem),calc((100dvh-var(--bars)-1rem)*16/9))] max-w-none overflow-hidden rounded-2xl border border-white/15 bg-neutral-950 p-0 text-sm text-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.6)] [--bars:4.5rem] backdrop:bg-black/75"
    >
      <header className="phone-p:flex-wrap phone-l:py-1 flex items-center gap-x-3 gap-y-1 py-2 pr-1.5 pl-4">
        <h2
          id="guide-video-title"
          className="flex-1 text-xs font-semibold tracking-[0.15em] whitespace-nowrap text-white/70 uppercase"
        >
          {t('Video hướng dẫn', 'Guide video')}
        </h2>
        <div
          role="radiogroup"
          aria-label={t('Ngôn ngữ của video', 'Video language')}
          className="phone-p:order-last phone-p:mr-2.5 phone-p:w-full flex gap-1 rounded-xl bg-white/5 p-0.5"
        >
          {LANGS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={lang === id}
              lang={id}
              onClick={() => setLang(id)}
              className={`phone-p:flex-1 rounded-lg px-3 py-1.5 text-xs whitespace-nowrap pointer-coarse:py-3 ${FOCUS} ${
                lang === id ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              {LANG_NAMES[id]}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Đóng video hướng dẫn', 'Close guide video')}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl leading-none text-white/60 hover:bg-white/10 hover:text-white ${FOCUS}`}
        >
          ×
        </button>
      </header>
      {/* Đổi bản = thẻ video mới: bản cũ dừng hẳn, bản mới chờ bấm phát. */}
      <GuideVideoPlayer key={lang} lang={lang} />
    </dialog>
  )
}

function GuideVideoPlayer({ lang }: { lang: Lang }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  const [failed, setFailed] = useState(false)
  const base = import.meta.env.BASE_URL
  const { file, length, megabytes } = GUIDE_VIDEOS[lang]

  // Đóng hoặc đổi bản giữa chừng: bỏ nguồn để trình duyệt ngừng tải phần còn lại.
  useEffect(() => {
    const video = videoRef.current
    const src = base + file
    if (video && !video.src) video.src = src
    return () => {
      video?.pause()
      video?.removeAttribute('src')
      video?.load()
    }
  }, [base, file])

  // Nút phát vừa biến mất: đưa focus vào video để phím cách, mũi tên dùng được ngay.
  useEffect(() => {
    if (started && !failed) videoRef.current?.focus()
  }, [started, failed])

  const play = () => {
    const video = videoRef.current
    if (!video) return
    if (failed) video.load()
    setFailed(false)
    setStarted(true)
    // Lỗi tải đã có onError; bị từ chối phát thì còn nút phát của trình duyệt.
    video.play().catch(() => {})
  }

  return (
    <div className="relative aspect-video w-full bg-black">
      <video
        ref={videoRef}
        className="h-full w-full"
        poster={base + GUIDE_POSTER}
        preload="none"
        playsInline
        controls={started && !failed}
        onError={() => setFailed(true)}
        aria-label={`${t('Video hướng dẫn', 'Guide video')} (${LANG_NAMES[lang]})`}
      />
      {(!started || failed) && (
        <button
          type="button"
          onClick={play}
          className="group absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/35 focus-visible:outline-none"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-black/70 text-white transition-colors group-hover:bg-neutral-800 group-focus-visible:ring-2 group-focus-visible:ring-sky-300">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span
            role={failed ? 'alert' : undefined}
            className="max-w-[90%] rounded-md bg-black/70 px-2.5 py-1 text-xs text-white/90"
          >
            {failed
              ? t(
                  'Không tải được video. Kiểm tra mạng rồi bấm để thử lại.',
                  'The video could not load. Check your connection, then press to try again.',
                )
              : `${t('Phát video', 'Play video')} · ${length} · ${megabytes} MB`}
          </span>
        </button>
      )}
    </div>
  )
}
