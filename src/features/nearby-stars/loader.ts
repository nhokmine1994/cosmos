import { create } from 'zustand'
import { parseRow, type GaiaRow, type GaiaStar } from './model'

interface NearbyState {
  status: 'idle' | 'loading' | 'ready' | 'error'
  stars: readonly GaiaStar[]
}

/** Trạng thái tải file sao lân cận (tĩnh, cùng gốc với app — không gọi API ngoài). */
export const useNearbyStars = create<NearbyState>(() => ({ status: 'idle', stars: [] }))

export const NEARBY_DATA_URL = `${import.meta.env.BASE_URL}data/gaia-nearby.json`

/** Tải một lần (gọi lại khi lỗi). */
export function loadNearbyStars(): void {
  const { status } = useNearbyStars.getState()
  if (status === 'loading' || status === 'ready') return
  useNearbyStars.setState({ status: 'loading' })
  fetch(NEARBY_DATA_URL)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status))
      return r.json() as Promise<{ stars: GaiaRow[] }>
    })
    .then((data) => {
      const stars = data.stars
        .filter((r) => Array.isArray(r) && r.length >= 6 && r[3] > 0)
        .map(parseRow)
      useNearbyStars.setState({ status: 'ready', stars })
    })
    .catch(() => useNearbyStars.setState({ status: 'error' }))
}
