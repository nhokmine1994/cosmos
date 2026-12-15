import type { CameraView } from '@/engine/camera'
import { clampSimTime, RATE_STEPS } from '@/engine/time/simClock'
import type { LibraryData, SavedView } from '@/stores/useLibraryStore'
import type { AppSettings, LayerVisibility, QualityLevel, SizeScale } from '@/types/app'

/** Phiên làm việc: thứ được hỏi trước khi khôi phục (camera, thời gian, đối tượng đang chọn). */
export interface SessionSnapshot {
  savedAt: number
  camera: CameraView
  simTimeMs: number
  timeScale: number
  playing: boolean
  selectedId: string | null
}

export const EXPORT_FORMAT = 'cosmos-export'
export const EXPORT_VERSION = 1

/** File JSON xuất ra: đủ để máy khác dựng lại đúng trạng thái. */
export interface ExportFile {
  format: typeof EXPORT_FORMAT
  version: number
  exportedAt: string
  settings: AppSettings
  library: LibraryData
  session: SessionSnapshot
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** File nhập tối đa (đủ rộng cho 50 góc nhìn + lịch sử; chặn file nhầm cỡ lớn). */
export const IMPORT_MAX_BYTES = 1_000_000
const ID_MAX = 64
const MAX_RATE = RATE_STEPS[RATE_STEPS.length - 1]
const QUALITIES: readonly QualityLevel[] = ['low', 'medium', 'high']
const SIZE_SCALES: readonly SizeScale[] = ['exaggerated', 'true']
/** Toạ độ hợp lệ: thiên hà ±10⁴ đơn vị, hệ ±10⁶ AU. */
const COORD_MAX = 1e6

class Invalid extends Error {}

const fail = (path: string, what: string): never => {
  throw new Invalid(`${path}: ${what}`)
}
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

function obj(v: unknown, path: string): Record<string, unknown> {
  return isObj(v) ? v : fail(path, 'cần một object')
}
function num(v: unknown, path: string, min = -Infinity, max = Infinity): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
    ? v
    : fail(path, `cần số trong [${min}, ${max}]`)
}
function bool(v: unknown, path: string): boolean {
  return typeof v === 'boolean' ? v : fail(path, 'cần true/false')
}
function id(v: unknown, path: string): string {
  return typeof v === 'string' && v.length > 0 && v.length <= ID_MAX && /^[\w.*+-]+$/.test(v)
    ? v
    : fail(path, 'mã không hợp lệ')
}
function oneOf<T extends string>(v: unknown, options: readonly T[], path: string): T {
  return options.includes(v as T) ? (v as T) : fail(path, `cần một trong ${options.join(', ')}`)
}
function vec3(v: unknown, path: string): [number, number, number] {
  if (!Array.isArray(v) || v.length !== 3) fail(path, 'cần [x, y, z]')
  const a = v as unknown[]
  return [
    num(a[0], `${path}[0]`, -COORD_MAX, COORD_MAX),
    num(a[1], `${path}[1]`, -COORD_MAX, COORD_MAX),
    num(a[2], `${path}[2]`, -COORD_MAX, COORD_MAX),
  ]
}
function list<T>(v: unknown, path: string, max: number, item: (x: unknown, p: string) => T): T[] {
  if (!Array.isArray(v)) fail(path, 'cần một mảng')
  return (v as unknown[]).slice(0, max).map((x, i) => item(x, `${path}[${i}]`))
}

export function parseCameraView(v: unknown, path = 'camera'): CameraView {
  const o = obj(v, path)
  const position = vec3(o.position, `${path}.position`)
  const target = vec3(o.target, `${path}.target`)
  if (o.scale === 'galaxy') {
    return {
      scale: 'galaxy',
      mode: oneOf(o.mode, ['orbit', 'free'], `${path}.mode`),
      position,
      target,
    }
  }
  if (o.scale === 'system') {
    return { scale: 'system', anchor: id(o.anchor, `${path}.anchor`), position, target }
  }
  return fail(`${path}.scale`, 'cần galaxy hoặc system')
}

export function parseSession(v: unknown, path = 'session'): SessionSnapshot {
  const o = obj(v, path)
  return {
    savedAt: num(o.savedAt, `${path}.savedAt`, 0),
    camera: parseCameraView(o.camera, `${path}.camera`),
    simTimeMs: clampSimTime(num(o.simTimeMs, `${path}.simTimeMs`)),
    timeScale: num(o.timeScale, `${path}.timeScale`, -MAX_RATE, MAX_RATE),
    playing: bool(o.playing, `${path}.playing`),
    selectedId: o.selectedId === null ? null : id(o.selectedId, `${path}.selectedId`),
  }
}

function parseLayers(v: unknown, defaults: LayerVisibility, path: string): LayerVisibility {
  const o = obj(v, path)
  const out = { ...defaults }
  for (const k of Object.keys(defaults) as (keyof LayerVisibility)[]) {
    if (k in o) out[k] = bool(o[k], `${path}.${k}`)
  }
  return out
}

/** Cài đặt: khoá thiếu lấy mặc định (file cũ hơn vẫn nhập được), khoá lạ bỏ qua. */
export function parseSettings(v: unknown, defaults: AppSettings, path = 'settings'): AppSettings {
  const o = obj(v, path)
  const pick = <K extends keyof AppSettings>(
    k: K,
    parse: (x: unknown, p: string) => AppSettings[K],
  ) => (k in o ? parse(o[k], `${path}.${k}`) : defaults[k])
  return {
    quality: pick('quality', (x, p) => oneOf(x, QUALITIES, p)),
    layers: pick('layers', (x, p) => parseLayers(x, defaults.layers, p)),
    timeScale: defaults.timeScale,
    sizeScale: pick('sizeScale', (x, p) => oneOf(x, SIZE_SCALES, p)),
    reducedMotion: pick('reducedMotion', bool),
    adaptiveQuality: pick('adaptiveQuality', bool),
  }
}

function parseSavedView(v: unknown, path: string): SavedView {
  const o = obj(v, path)
  const name = typeof o.name === 'string' ? o.name.trim().slice(0, 60) : ''
  return {
    id: id(o.id, `${path}.id`),
    name: name || 'Góc nhìn',
    createdAt: num(o.createdAt, `${path}.createdAt`, 0),
    view: parseCameraView(o.view, `${path}.view`),
    simTimeMs: clampSimTime(num(o.simTimeMs, `${path}.simTimeMs`)),
  }
}

export function parseLibrary(v: unknown, path = 'library'): LibraryData {
  const o = obj(v, path)
  return {
    bookmarks: list(o.bookmarks ?? [], `${path}.bookmarks`, 500, id),
    searchHistory: list(o.searchHistory ?? [], `${path}.searchHistory`, 50, id),
    views: list(o.views ?? [], `${path}.views`, 50, parseSavedView),
  }
}

/** Đọc file xuất: kiểm tra định dạng, phiên bản, từng trường; lỗi có đường dẫn để báo người dùng. */
export function parseExport(text: string, defaults: AppSettings): ParseResult<ExportFile> {
  if (text.length > IMPORT_MAX_BYTES) return { ok: false, error: 'File quá lớn.' }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'Không phải JSON hợp lệ.' }
  }
  try {
    const o = obj(raw, 'file')
    if (o.format !== EXPORT_FORMAT) return { ok: false, error: 'Không phải file xuất của COSMOS.' }
    const version = num(o.version, 'version', 1)
    if (version > EXPORT_VERSION) {
      return { ok: false, error: `File từ phiên bản mới hơn (v${version}); hãy cập nhật COSMOS.` }
    }
    return {
      ok: true,
      value: {
        format: EXPORT_FORMAT,
        version,
        exportedAt: typeof o.exportedAt === 'string' ? o.exportedAt : '',
        settings: parseSettings(o.settings, defaults),
        library: parseLibrary(o.library),
        session: parseSession(o.session),
      },
    }
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: `Dữ liệu sai ở ${e.message}` }
    throw e
  }
}

/** Đọc phiên đã autosave (lỗi/cũ → null, coi như không có). */
export function readStoredSession(v: unknown): SessionSnapshot | null {
  try {
    return parseSession(v)
  } catch {
    return null
  }
}
