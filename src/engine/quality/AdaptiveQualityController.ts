import { QUALITY_STEPS } from './qualitySteps'

export interface AdaptiveQualityOptions {
  /** FPS trung bình dưới mức này kéo dài → nghi quá tải. */
  lowFps: number
  /** FPS trung bình từ mức này trở lên được tính là "ổn định". */
  stableFps: number
  /** Độ dài một cửa sổ đo (giây). */
  windowSeconds: number
  /** Số cửa sổ quá tải liên tiếp trước khi hạ bậc. */
  lowWindowsToDrop: number
  /** Thời gian ổn định trước khi thử nâng bậc (giây); nhân đôi mỗi lần thử thất bại. */
  upgradeHoldSeconds: number
  maxUpgradeHoldSeconds: number
  /** Frame dài hơn mức này (giây) bị bỏ qua: tab ẩn, đứng hình, trình duyệt hãm rAF mạnh. */
  maxFrameSeconds: number
  /** Bỏ qua lúc khởi động (biên dịch shader, sinh dữ liệu). */
  warmupSeconds: number
  /** Chi phí render một frame (ms, đo đồng bộ) từ mức này VÀ chiếm phần lớn khoảng frame → quá tải. */
  busyCostMs: number
  /** Chi phí ≤ mức này → còn dư nhiều, tính là "ổn định" dù FPS bị trình duyệt khoá thấp. */
  idleCostMs: number
  /** Dùng lại kết quả đo chi phí trong khoảng này (giây) để không gây khựng liên tục. */
  probeCacheSeconds: number
}

export const DEFAULT_ADAPTIVE_OPTIONS: AdaptiveQualityOptions = {
  lowFps: 55,
  stableFps: 58,
  windowSeconds: 0.5,
  lowWindowsToDrop: 2,
  upgradeHoldSeconds: 8,
  maxUpgradeHoldSeconds: 120,
  maxFrameSeconds: 0.1,
  warmupSeconds: 2,
  busyCostMs: 12,
  idleCostMs: 7,
  probeCacheSeconds: 5,
}

/** Tỉ lệ chi phí render / khoảng frame để coi là GPU (chứ không phải trình duyệt) giới hạn FPS. */
const BUSY_SHARE = 0.6

/**
 * Đo chi phí thật của một frame (ms), vd. render + readPixels đồng bộ. Đắt (gây khựng ~1 frame)
 * nên controller chỉ gọi khi FPS đã thấp. Không có → chỉ dựa vào FPS.
 */
export type FrameCostProbe = () => number

/**
 * Tự hạ/nâng bậc chất lượng theo FPS thực đo. Logic thuần, không phụ thuộc React hay three.js:
 * gọi `update(dt, probe)` mỗi frame, đọc `level`.
 *
 * FPS thấp không phải lúc nào cũng do GPU: trình duyệt có thể khoá 30 FPS (tiết kiệm pin, tab
 * nền, pane xem trước). Vì vậy khi FPS thấp, controller gọi `probe` đo chi phí render thật; chỉ
 * hạ bậc khi chi phí đó lớn.
 */
export class AdaptiveQualityController {
  level = 0
  readonly maxLevel = QUALITY_STEPS.length - 1
  lastFps = 0
  /** Chi phí frame đo gần nhất (ms); NaN nếu chưa đo. */
  lastCostMs = NaN
  private readonly o: AdaptiveQualityOptions
  private elapsed = 0
  private windowTime = 0
  private windowFrames = 0
  private lowWindows = 0
  private stableTime = 0
  private upgradeHold: number
  /** Thời điểm nâng bậc gần nhất; nếu tụt lại ngay sau đó thì lần nâng đó thất bại. */
  private lastUpgradeAt = -Infinity
  private settleUntil: number
  private freshStats = false
  private probedAt = -Infinity

  constructor(options: Partial<AdaptiveQualityOptions> = {}) {
    this.o = { ...DEFAULT_ADAPTIVE_OPTIONS, ...options }
    this.upgradeHold = this.o.upgradeHoldSeconds
    this.settleUntil = this.o.warmupSeconds
  }

  /** Trả về true nếu bậc vừa thay đổi. */
  update(dt: number, probe?: FrameCostProbe): boolean {
    if (!(dt > 0) || dt > this.o.maxFrameSeconds) {
      // Frame bất thường: bỏ cả cửa sổ đang đo để không trộn dữ liệu cũ/mới.
      this.clearWindow()
      return false
    }
    this.elapsed += dt
    if (this.elapsed < this.settleUntil) return false

    this.windowTime += dt
    this.windowFrames++
    if (this.windowTime < this.o.windowSeconds) return false

    const fps = this.windowFrames / this.windowTime
    const windowTime = this.windowTime
    this.clearWindow()
    this.lastFps = fps
    this.freshStats = true

    let stable = fps >= this.o.stableFps
    if (fps < this.o.lowFps) {
      const cost = this.frameCost(probe)
      const measured = !Number.isNaN(cost)
      const busy = !measured || (cost >= this.o.busyCostMs && cost >= BUSY_SHARE * (1000 / fps))
      if (busy) {
        this.stableTime = 0
        this.lowWindows++
        if (this.lowWindows >= this.o.lowWindowsToDrop && this.level < this.maxLevel) {
          if (this.elapsed - this.lastUpgradeAt < this.upgradeHold) {
            this.upgradeHold = Math.min(this.upgradeHold * 2, this.o.maxUpgradeHoldSeconds)
          }
          return this.setLevel(this.level + 1)
        }
        return false
      }
      // FPS thấp nhưng render rẻ: trình duyệt/CPU giới hạn, hạ chất lượng không giúp gì.
      stable = cost <= this.o.idleCostMs
    }

    this.lowWindows = 0
    if (stable && this.level > 0) {
      this.stableTime += windowTime
      if (this.stableTime >= this.upgradeHold) {
        this.lastUpgradeAt = this.elapsed
        return this.setLevel(this.level - 1)
      }
    }
    return false
  }

  /** true một lần sau mỗi cửa sổ đo mới (để hiển thị/ghi số liệu). */
  takeFreshStats(): boolean {
    const fresh = this.freshStats
    this.freshStats = false
    return fresh
  }

  reset() {
    this.setLevel(0)
    this.upgradeHold = this.o.upgradeHoldSeconds
  }

  private frameCost(probe?: FrameCostProbe): number {
    if (!probe) return NaN
    if (this.elapsed - this.probedAt >= this.o.probeCacheSeconds) {
      this.lastCostMs = probe()
      this.probedAt = this.elapsed
    }
    return this.lastCostMs
  }

  private clearWindow() {
    this.windowTime = 0
    this.windowFrames = 0
  }

  private setLevel(level: number): boolean {
    const changed = level !== this.level
    this.level = level
    this.lowWindows = 0
    this.stableTime = 0
    // Cho GPU/trình duyệt ổn định sau khi đổi kích thước buffer; chi phí cũ thuộc bậc trước.
    this.settleUntil = this.elapsed + this.o.windowSeconds
    this.probedAt = -Infinity
    this.clearWindow()
    return changed
  }
}
