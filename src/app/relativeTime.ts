/** "vừa xong", "5 phút trước", "2 giờ trước", "3 ngày trước", hoặc ngày khi lâu hơn một tuần. */
export function relativeTime(ms: number, now = Date.now()): string {
  const s = Math.max(0, (now - ms) / 1000)
  if (s < 60) return 'vừa xong'
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`
  if (s < 86_400) return `${Math.floor(s / 3600)} giờ trước`
  if (s < 7 * 86_400) return `${Math.floor(s / 86_400)} ngày trước`
  return new Date(ms).toLocaleDateString('vi-VN')
}
