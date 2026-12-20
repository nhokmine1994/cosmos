/** Tên file theo giờ địa phương: cosmos-20261220-153045.png */
export function photoFileName(date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const day = `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}`
  return `cosmos-${day}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}.png`
}

function download(file: File) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export type SaveResult = 'shared' | 'cancelled' | 'downloaded'

/**
 * Lưu ảnh vào máy. `touch` (điện thoại, máy tính bảng): mở bảng chia sẻ của hệ điều hành, ở đó có
 * "Lưu hình ảnh"; không có hoặc bị chặn thì tải về như trên máy tính.
 */
export async function savePhoto(file: File, touch: boolean): Promise<SaveResult> {
  const data = { files: [file] }
  if (touch && navigator.canShare?.(data)) {
    try {
      await navigator.share(data)
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled'
    }
  }
  download(file)
  return 'downloaded'
}
