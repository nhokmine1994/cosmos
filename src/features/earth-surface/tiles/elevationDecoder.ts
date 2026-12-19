export interface ElevationDecoder {
  decode: (blob: Blob) => Promise<Float32Array>
  dispose: () => void
}

/** Bọc `elevationWorker` thành Promise. Worker chỉ khởi tạo khi có ô đầu tiên. */
export function createElevationDecoder(): ElevationDecoder {
  let worker: Worker | null = null
  let nextId = 1
  const pending = new Map<
    number,
    { resolve: (h: Float32Array) => void; reject: (e: Error) => void }
  >()
  const failAll = (message: string) => {
    for (const p of pending.values()) p.reject(new Error(message))
    pending.clear()
  }
  return {
    decode(blob) {
      if (!worker) {
        worker = new Worker(new URL('./elevationWorker.ts', import.meta.url), { type: 'module' })
        worker.onmessage = (
          e: MessageEvent<{ id: number; heights?: Float32Array; error?: string }>,
        ) => {
          const p = pending.get(e.data.id)
          pending.delete(e.data.id)
          if (e.data.heights) p?.resolve(e.data.heights)
          else p?.reject(new Error(e.data.error ?? 'decode'))
        }
        worker.onerror = () => failAll('elevation worker')
      }
      const id = nextId++
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject })
        worker!.postMessage({ id, blob })
      })
    },
    dispose() {
      failAll('disposed')
      worker?.terminate()
      worker = null
    },
  }
}
