/** Mức âm lượng (hệ số biên độ). Nhạc nền chỉ là nền: file đã −17 LUFS, phát ở khoảng −34 LUFS. */
export const MUSIC_GAIN = 0.15
export const SELECT_GAIN = 0.12
export const FLIGHT_GAIN = 0.048
export const SHUTTER_GAIN = 0.12

/** Nhạc vào từ từ, tắt gọn (giây). */
export const MUSIC_FADE_IN = 2.5
export const MUSIC_FADE_OUT = 0.4

/** Hai bản nén của cùng bản nhạc: Opus cho trình duyệt đọc được, MP3 cho Safari cũ. */
export const MUSIC_FILES = {
  opus: 'audio/ambient.ogg',
  mp3: 'audio/ambient.mp3',
} as const
