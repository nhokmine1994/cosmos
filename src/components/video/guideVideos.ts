import type { Lang } from '@/i18n'

export interface GuideVideo {
  file: string
  /** Độ dài (phút:giây) và dung lượng (MB), báo trước khi tải. */
  length: string
  megabytes: number
}

/** Hai bản video hướng dẫn trong `public/video/` (720p, H.264 + AAC, phụ đề in sẵn trong hình). */
export const GUIDE_VIDEOS: Record<Lang, GuideVideo> = {
  vi: { file: 'video/guide-vi.mp4', length: '3:10', megabytes: 22 },
  en: { file: 'video/guide-en.mp4', length: '2:35', megabytes: 18 },
}

export const GUIDE_POSTER = 'video/poster.jpg'
