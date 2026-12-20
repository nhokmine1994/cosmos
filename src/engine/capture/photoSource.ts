/**
 * Nơi lấy hình cho ảnh chụp: đưa canvas vừa vẽ xong cho `copy` và trả về kết quả của nó. Hình chỉ
 * chắc chắn còn trong lúc `copy` chạy (WebGL xoá buffer sau mỗi frame), nên `copy` phải chép ngay.
 */
export type PhotoSource = <T>(copy: (canvas: HTMLCanvasElement) => T) => T

const sources: PhotoSource[] = []

/** Nguồn đăng ký sau cùng được dùng (hộp cát phủ lên cảnh 3D thì chụp hộp cát). */
export function registerPhotoSource(source: PhotoSource): () => void {
  sources.push(source)
  return () => {
    const i = sources.indexOf(source)
    if (i >= 0) sources.splice(i, 1)
  }
}

export function currentPhotoSource(): PhotoSource | null {
  return sources.at(-1) ?? null
}
