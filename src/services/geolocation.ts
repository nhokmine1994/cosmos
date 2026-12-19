export interface GeoFix {
  lat: number
  lon: number
  accuracyM: number
}

export type GeoFailure = 'unsupported' | 'denied' | 'unavailable' | 'timeout'
export type GeoResult = { ok: true; fix: GeoFix } | { ok: false; reason: GeoFailure }

const TIMEOUT_MS = 15_000
/** Chấp nhận vị trí trình duyệt đã có trong một phút gần nhất. */
const MAX_AGE_MS = 60_000

/**
 * Hỏi vị trí một lần (trình duyệt tự xin quyền nếu chưa có). Không bao giờ ném lỗi. Không theo dõi
 * liên tục, không cần độ chính xác cao: ảnh vệ tinh chỉ nét tới ~10 m.
 */
export function locateOnce(
  geolocation: Geolocation | undefined = globalThis.navigator?.geolocation,
): Promise<GeoResult> {
  if (!geolocation) return Promise.resolve({ ok: false, reason: 'unsupported' })
  return new Promise((resolve) => {
    try {
      geolocation.getCurrentPosition(
        ({ coords }) => {
          const { latitude: lat, longitude: lon, accuracy } = coords
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
            resolve({ ok: false, reason: 'unavailable' })
            return
          }
          resolve({ ok: true, fix: { lat, lon, accuracyM: Math.max(0, accuracy || 0) } })
        },
        (e) =>
          resolve({
            ok: false,
            reason: e.code === 1 ? 'denied' : e.code === 3 ? 'timeout' : 'unavailable',
          }),
        { enableHighAccuracy: false, timeout: TIMEOUT_MS, maximumAge: MAX_AGE_MS },
      )
    } catch {
      resolve({ ok: false, reason: 'unavailable' })
    }
  })
}
