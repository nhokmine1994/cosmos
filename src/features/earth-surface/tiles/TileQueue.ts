/** Máy chủ trả lời ô này không có (404/403): không thử lại, không tính là mất mạng. */
export class MissingTileError extends Error {}

export interface TileQueueOptions<T> {
  load: (key: string, signal: AbortSignal) => Promise<T>
  /** Giải phóng tài nguyên (texture) khi ô bị đẩy khỏi bộ nhớ đệm. */
  release?: (value: T) => void
  /** Chạy trên luồng chính khi ô sẵn sàng (vd. tải lên GPU), tối đa `activatePerUpdate` ô mỗi lần. */
  activate?: (value: T) => void
  maxConcurrent: number
  maxEntries: number
  activatePerUpdate?: number
  timeoutMs?: number
}

interface Entry<T> {
  value: T
  lastUsed: number
}
interface Flight {
  controller: AbortController
  lastWanted: number
  timedOut: boolean
}

/** Ô đang tải nhưng không còn cần trong khoảng này (ms) thì huỷ (zoom lướt qua nhiều mức). */
const ABANDON_MS = 400
/** Số lỗi liên tiếp để coi là mất kết nối. */
const OFFLINE_FAILURES = 4
const BACKOFF_MIN_MS = 2_000
const BACKOFF_MAX_MS = 30_000
const MISSING_RETRY_MS = 10 * 60_000

/**
 * Hàng đợi tải ô theo nhu cầu từng frame + bộ nhớ đệm LRU. Mỗi frame gọi `update(wants)`: ô cần
 * nhất tải trước, ô không còn cần bị huỷ. Lỗi: từng ô thử lại thưa dần; lỗi liên tiếp → cả hàng đợi
 * lùi dần và chỉ dò từng ô một cho tới khi có mạng lại. Không phụ thuộc three.js hay React.
 */
export class TileQueue<T> {
  private readonly entries = new Map<string, Entry<T>>()
  private readonly flights = new Map<string, Flight>()
  private readonly loaded: { key: string; value: T }[] = []
  private readonly retryAt = new Map<string, { at: number; tries: number }>()
  private readonly o: Required<
    Pick<TileQueueOptions<T>, 'activatePerUpdate' | 'timeoutMs' | 'maxConcurrent' | 'maxEntries'>
  > &
    TileQueueOptions<T>
  private failures = 0
  private pausedUntil = 0
  private now = 0
  private disposed = false

  constructor(options: TileQueueOptions<T>) {
    this.o = { activatePerUpdate: 4, timeoutMs: 20_000, ...options }
  }

  /** Nhiều lỗi liên tiếp, chưa có ô nào tải được lại. */
  get offline(): boolean {
    return this.failures >= OFFLINE_FAILURES
  }
  get size(): number {
    return this.entries.size
  }
  get inFlight(): number {
    return this.flights.size
  }

  /** Giá trị nếu đã sẵn sàng; đánh dấu vừa dùng. */
  get(key: string): T | undefined {
    const e = this.entries.get(key)
    if (!e) return undefined
    e.lastUsed = this.now
    return e.value
  }

  has(key: string): boolean {
    return this.entries.has(key)
  }

  /** `wants`: khoá → ưu tiên (nhỏ = tải trước). */
  update(wants: ReadonlyMap<string, number>, now: number) {
    if (this.disposed) return
    this.now = now
    for (let i = 0; i < this.o.activatePerUpdate && this.loaded.length > 0; i++) {
      const { key, value } = this.loaded.shift()!
      this.o.activate?.(value)
      this.entries.set(key, { value, lastUsed: now })
    }
    for (const [key, f] of this.flights) {
      if (wants.has(key)) f.lastWanted = now
      else if (now - f.lastWanted > ABANDON_MS) {
        this.flights.delete(key)
        f.controller.abort()
      }
    }
    this.evict(now)
    if (now < this.pausedUntil) return
    const limit = this.offline ? 1 : this.o.maxConcurrent
    if (this.flights.size >= limit) return
    const waiting = new Set(this.loaded.map((l) => l.key))
    const todo: [string, number][] = []
    for (const [key, priority] of wants) {
      if (this.entries.has(key) || this.flights.has(key) || waiting.has(key)) continue
      if ((this.retryAt.get(key)?.at ?? 0) > now) continue
      todo.push([key, priority])
    }
    todo.sort((a, b) => a[1] - b[1])
    for (const [key] of todo) {
      if (this.flights.size >= limit) break
      this.start(key, now)
    }
  }

  /** Huỷ mọi lượt tải đang chạy, giữ bộ nhớ đệm (khi rời Trái Đất). */
  cancelAll() {
    for (const f of this.flights.values()) f.controller.abort()
    this.flights.clear()
  }

  dispose() {
    this.disposed = true
    this.cancelAll()
    for (const e of this.entries.values()) this.o.release?.(e.value)
    for (const l of this.loaded) this.o.release?.(l.value)
    this.entries.clear()
    this.loaded.length = 0
  }

  private start(key: string, now: number) {
    const flight: Flight = { controller: new AbortController(), lastWanted: now, timedOut: false }
    this.flights.set(key, flight)
    const timer = setTimeout(() => {
      flight.timedOut = true
      flight.controller.abort()
    }, this.o.timeoutMs)
    this.o
      .load(key, flight.controller.signal)
      .then(
        (value) => {
          // Đã huỷ trong lúc giải mã: bỏ kết quả.
          if (this.disposed || this.flights.get(key) !== flight) {
            this.o.release?.(value)
            return
          }
          this.flights.delete(key)
          this.loaded.push({ key, value })
          this.retryAt.delete(key)
          this.failures = 0
          this.pausedUntil = 0
        },
        (error: unknown) => {
          if (this.flights.get(key) !== flight) return
          this.flights.delete(key)
          if (flight.controller.signal.aborted && !flight.timedOut) return
          this.onFailure(key, error instanceof MissingTileError)
        },
      )
      .finally(() => clearTimeout(timer))
  }

  private onFailure(key: string, missing: boolean) {
    if (missing) {
      this.retryAt.set(key, { at: this.now + MISSING_RETRY_MS, tries: 1 })
      return
    }
    const tries = (this.retryAt.get(key)?.tries ?? 0) + 1
    const wait = (n: number) => Math.min(BACKOFF_MAX_MS, BACKOFF_MIN_MS * 2 ** n)
    this.retryAt.set(key, { at: this.now + wait(tries - 1), tries })
    this.failures++
    if (this.offline) {
      this.pausedUntil = this.now + wait(Math.min(4, this.failures - OFFLINE_FAILURES))
    }
  }

  /** Bỏ ô cũ nhất khi quá trần; ô dùng trong lượt này không bao giờ bị bỏ. */
  private evict(now: number) {
    if (this.entries.size <= this.o.maxEntries) return
    const old = [...this.entries].filter(([, e]) => now - e.lastUsed > 500)
    old.sort((a, b) => a[1].lastUsed - b[1].lastUsed)
    for (const [key, e] of old.slice(0, this.entries.size - this.o.maxEntries)) {
      this.entries.delete(key)
      this.o.release?.(e.value)
    }
  }
}
