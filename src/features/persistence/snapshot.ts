import type { CameraView } from '@/engine/camera'
import { parseCreations } from '@/features/creation/model/parse'
import { clampSimTime, RATE_STEPS } from '@/engine/time/simClock'
import type { LibraryData, SavedView } from '@/stores/useLibraryStore'
import type {
  AppSettings,
  EffectSettings,
  LayerVisibility,
  QualityLevel,
  SizeScale,
} from '@/types/app'
import type { CreatedObject } from '@/types/creation'
import {
  bool,
  fail,
  id,
  list,
  num,
  obj,
  oneOf,
  ValidationError,
  vec3 as vec3Of,
} from '@/utils/validate'
import { t } from '@/i18n'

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
/** v2 (Phase 6): thêm `creations`. File v1 vẫn nhập được (giữ nguyên đối tượng tự tạo hiện có). */
export const EXPORT_VERSION = 2

/** File JSON xuất ra: đủ để máy khác dựng lại đúng trạng thái. */
export interface ExportFile {
  format: typeof EXPORT_FORMAT
  version: number
  exportedAt: string
  settings: AppSettings
  library: LibraryData
  session: SessionSnapshot
  /** Sao / hành tinh tự tạo (v2+); null = file v1, không đụng tới đối tượng hiện có. */
  creations: CreatedObject[] | null
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** File nhập tối đa (đủ rộng cho 50 góc nhìn + lịch sử; chặn file nhầm cỡ lớn). */
export const IMPORT_MAX_BYTES = 1_000_000
const MAX_RATE = RATE_STEPS[RATE_STEPS.length - 1]
const QUALITIES: readonly QualityLevel[] = ['low', 'medium', 'high']
const SIZE_SCALES: readonly SizeScale[] = ['exaggerated', 'true']
/** Toạ độ hợp lệ: thiên hà ±10⁴ đơn vị, hệ ±10⁶ AU. */
const COORD_MAX = 1e6
const vec3 = (v: unknown, path: string) => vec3Of(v, path, COORD_MAX)

/** Góc nhìn mặt đất (Trái Đất): giá trị ngoài khoảng là file hỏng, camera tự kẹp phần còn lại. */
function parseSurface(v: unknown, path: string) {
  const o = obj(v, path)
  return {
    lat: num(o.lat, `${path}.lat`, -90, 90),
    lon: num(o.lon, `${path}.lon`, -180, 180),
    range: num(o.range, `${path}.range`, 0, 10),
    heading: num(o.heading, `${path}.heading`, -360, 360),
    tilt: num(o.tilt, `${path}.tilt`, 0, 90),
  }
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
    const anchor = id(o.anchor, `${path}.anchor`)
    const surface =
      o.surface === undefined ? {} : { surface: parseSurface(o.surface, `${path}.surface`) }
    if (o.host === undefined || o.host === 'sun') {
      return { scale: 'system', anchor, position, target, ...surface }
    }
    return {
      scale: 'system',
      host: id(o.host, `${path}.host`),
      anchor,
      position,
      target,
      ...surface,
    }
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

function parseEffects(v: unknown, defaults: EffectSettings, path: string): EffectSettings {
  const o = obj(v, path)
  return {
    bloom: 'bloom' in o ? bool(o.bloom, `${path}.bloom`) : defaults.bloom,
    bloomIntensity:
      'bloomIntensity' in o
        ? num(o.bloomIntensity, `${path}.bloomIntensity`, 0, 1.5)
        : defaults.bloomIntensity,
    starGlow: 'starGlow' in o ? bool(o.starGlow, `${path}.starGlow`) : defaults.starGlow,
    cosmicDust: 'cosmicDust' in o ? bool(o.cosmicDust, `${path}.cosmicDust`) : defaults.cosmicDust,
    atmosphereGlow:
      'atmosphereGlow' in o
        ? bool(o.atmosphereGlow, `${path}.atmosphereGlow`)
        : defaults.atmosphereGlow,
  }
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
    effects: pick('effects', (x, p) => parseEffects(x, defaults.effects, p)),
    timeScale: defaults.timeScale,
    sizeScale: pick('sizeScale', (x, p) => oneOf(x, SIZE_SCALES, p)),
    reducedMotion: pick('reducedMotion', bool),
    adaptiveQuality: pick('adaptiveQuality', bool),
    earthDetail: pick('earthDetail', bool),
    language: pick('language', (x, p) => oneOf(x, LANGUAGES, p)),
    keyBindings: pick('keyBindings', parseKeyBindings),
  }
}

const LANGUAGES = ['vi', 'en'] as const

/** Phím tắt: id hành động → mã phím (KeyboardEvent.code). Mục không hợp lệ bị bỏ qua. */
function parseKeyBindings(v: unknown, path: string): Record<string, string> {
  const o = obj(v, path)
  const out: Record<string, string> = {}
  for (const [k, code] of Object.entries(o)) {
    if (/^[a-zA-Z]{1,32}$/.test(k) && typeof code === 'string' && /^[A-Za-z0-9]{1,24}$/.test(code))
      out[k] = code
  }
  return out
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
  if (text.length > IMPORT_MAX_BYTES)
    return { ok: false, error: t('File quá lớn.', 'File too large.') }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: t('Không phải JSON hợp lệ.', 'Not valid JSON.') }
  }
  try {
    const o = obj(raw, 'file')
    if (o.format !== EXPORT_FORMAT)
      return {
        ok: false,
        error: t('Không phải file xuất của COSMOS.', 'Not a COSMOS export file.'),
      }
    const version = num(o.version, 'version', 1)
    if (version > EXPORT_VERSION) {
      return {
        ok: false,
        error: t(
          `File từ phiên bản mới hơn (v${version}); hãy cập nhật COSMOS.`,
          `File from a newer version (v${version}); please update COSMOS.`,
        ),
      }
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
        creations: version >= 2 ? parseCreations(o.creations ?? []) : null,
      },
    }
  } catch (e) {
    if (e instanceof ValidationError)
      return { ok: false, error: `${t('Dữ liệu sai ở', 'Invalid data at')} ${e.message}` }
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
