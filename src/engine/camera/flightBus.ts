/** Báo mỗi frame camera có đang tự bay hay không, để tính năng khác (âm thanh) không phụ thuộc camera. */
type FlightListener = (flying: boolean) => void

const listeners = new Set<FlightListener>()
let wasFlying = false

export function onFlightFrame(listener: FlightListener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Đang bay: báo mỗi frame. Hết bay: báo đúng một lần. */
export function emitFlightFrame(flying: boolean) {
  if (!flying && !wasFlying) return
  wasFlying = flying
  for (const l of listeners) l(flying)
}
