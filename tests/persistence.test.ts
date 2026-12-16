import { describe, expect, it } from 'vitest'
import { relativeTime } from '@/app/relativeTime'
import { describeView, suggestViewName } from '@/app/viewDescription'
import { SIM_RANGE } from '@/engine/time/simClock'
import {
  EXPORT_FORMAT,
  EXPORT_VERSION,
  parseExport,
  parseSettings,
  readStoredSession,
  type ExportFile,
} from '@/features/persistence/snapshot'
import { exportFileName } from '@/features/persistence/exportFile'
import { DEFAULT_SETTINGS } from '@/stores/useAppStore'

const SESSION = {
  savedAt: 1_797_354_938_227,
  camera: {
    scale: 'system',
    anchor: 'saturn',
    position: [0.0011, 0.0024, 0.0003],
    target: [0, 0, 0],
  },
  simTimeMs: 1_829_526_637_784,
  timeScale: 2_629_746,
  playing: false,
  selectedId: 'saturn',
}

const FILE: ExportFile = {
  format: EXPORT_FORMAT,
  version: EXPORT_VERSION,
  exportedAt: '2026-12-15T17:15:38.227Z',
  settings: { ...DEFAULT_SETTINGS, quality: 'medium', sizeScale: 'true' },
  library: {
    bookmarks: ['altair'],
    searchHistory: ['saturn', 'sun'],
    views: [
      {
        id: 'v1',
        name: 'Quanh Sao Thổ',
        createdAt: 1,
        view: SESSION.camera as ExportFile['session']['camera'],
        simTimeMs: SESSION.simTimeMs,
      },
    ],
  },
  session: SESSION as ExportFile['session'],
  creations: [
    {
      kind: 'star',
      id: 'cs-a',
      name: 'Aurora',
      position: [10, 0.5, 200],
      radiusSolar: 1.2,
      color: '#aabfff',
      luminosity: 1.6,
      glow: 0.6,
      createdAt: 1,
    },
    {
      kind: 'planet',
      id: 'cs-a-p1',
      name: 'Aurora b',
      hostId: 'cs-a',
      radiusEarth: 1.1,
      color: '#3366aa',
      surface: 'ocean',
      atmosphere: true,
      atmosphereColor: '#88bbff',
      rings: false,
      moons: 1,
      dayHours: 24,
      orbit: { aAu: 1.2, e: 0.05, iDeg: 2, phaseDeg: 30, nodeDeg: 10 },
      createdAt: 2,
    },
  ],
}

const parse = (v: unknown) => parseExport(JSON.stringify(v), DEFAULT_SETTINGS)

describe('file xuất / nhập', () => {
  it('xuất → nhập ra đúng dữ liệu (khứ hồi)', () => {
    const r = parse(FILE)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value).toEqual(FILE)
  })
  it('từ chối JSON hỏng, sai định dạng, phiên bản mới hơn', () => {
    expect(parseExport('{', DEFAULT_SETTINGS)).toMatchObject({ ok: false })
    expect(parse({ ...FILE, format: 'other' })).toMatchObject({ ok: false })
    const newer = parse({ ...FILE, version: EXPORT_VERSION + 1 })
    expect(newer.ok).toBe(false)
    if (!newer.ok) expect(newer.error).toMatch(/mới hơn/)
  })
  it('file v1 (chưa có đối tượng tự tạo) vẫn nhập được, không đụng đối tượng hiện có', () => {
    const v1: Partial<ExportFile> = { ...FILE, version: 1 }
    delete v1.creations
    const r = parse(v1)
    expect(r.ok && r.value.creations).toBeNull()
  })
  it('v2: hành tinh mồ côi bị bỏ, dữ liệu sai báo đúng chỗ', () => {
    const orphan = { ...FILE.creations![1], id: 'cs-x-p1', hostId: 'cs-x' }
    const r = parse({ ...FILE, creations: [...FILE.creations!, orphan] })
    expect(r.ok && r.value.creations?.map((o) => o.id)).toEqual(['cs-a', 'cs-a-p1'])
    const bad = parse({ ...FILE, creations: [{ ...FILE.creations![0], radiusSolar: 'x' }] })
    expect(!bad.ok && bad.error).toContain('creations[0].radiusSolar')
  })
  it('góc nhìn trong hệ sao tự tạo mô tả theo tên sao chủ khi biết tên', () => {
    const view = { ...SESSION.camera, host: 'cs-unknown' } as ExportFile['session']['camera']
    expect(describeView(view, Date.UTC(2027, 11, 23))).toMatch(/^Hệ sao tự tạo · /)
  })
  it('báo đúng chỗ sai', () => {
    const bad = parse({
      ...FILE,
      session: { ...SESSION, camera: { ...SESSION.camera, position: [0, 'x', 0] } },
    })
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.error).toContain('session.camera.position[1]')
  })
  it('chặn toạ độ vô lý, mã lạ, tốc độ vượt thang', () => {
    const far = { ...SESSION, camera: { ...SESSION.camera, position: [1e9, 0, 0] } }
    expect(parse({ ...FILE, session: far }).ok).toBe(false)
    expect(parse({ ...FILE, library: { ...FILE.library, bookmarks: ['<script>'] } }).ok).toBe(false)
    expect(parse({ ...FILE, session: { ...SESSION, timeScale: 1e12 } }).ok).toBe(false)
  })
  it('kẹp thời điểm vào khoảng dữ liệu hợp lệ', () => {
    const r = parse({ ...FILE, session: { ...SESSION, simTimeMs: 0 } })
    expect(r.ok && r.value.session.simTimeMs).toBe(Math.max(0, SIM_RANGE.min))
  })
  it('cài đặt: thiếu khoá → mặc định, khoá lạ bỏ qua, tốc độ không lấy từ cài đặt', () => {
    const s = parseSettings(
      { quality: 'low', layers: { grid: true }, extra: 1, timeScale: 999 },
      DEFAULT_SETTINGS,
    )
    expect(s.quality).toBe('low')
    expect(s.layers).toEqual({ ...DEFAULT_SETTINGS.layers, grid: true })
    expect(s.timeScale).toBe(DEFAULT_SETTINGS.timeScale)
    expect(s).not.toHaveProperty('extra')
  })
  it('tên file theo giờ địa phương', () => {
    expect(exportFileName(new Date(2026, 11, 16, 9, 5))).toBe('cosmos-2026-12-16-0905.json')
  })
})

describe('phiên đã lưu', () => {
  it('đọc được phiên hợp lệ; rác hoặc trống → null', () => {
    expect(readStoredSession(SESSION)?.camera).toEqual(SESSION.camera)
    expect(readStoredSession(null)).toBeNull()
    expect(readStoredSession({ camera: 'x' })).toBeNull()
  })
  it('góc nhìn thiên hà ở chế độ Free vẫn hợp lệ', () => {
    const galaxy = {
      ...SESSION,
      camera: { scale: 'galaxy', mode: 'free', position: [0, 420, 640], target: [0, 0, 0] },
    }
    expect(readStoredSession(galaxy)?.camera.scale).toBe('galaxy')
  })
})

describe('mô tả góc nhìn', () => {
  it('trong hệ: tên thiên thể neo + ngày', () => {
    const view = SESSION.camera as ExportFile['session']['camera']
    expect(suggestViewName(view)).toBe('Quanh Sao Thổ')
    expect(describeView(view, Date.UTC(2027, 11, 23))).toBe('Hệ Mặt Trời · Sao Thổ · 23/12/2027')
  })
  it('thiên hà: nhìn vào một thiên thể / toàn cảnh', () => {
    expect(
      suggestViewName({
        scale: 'galaxy',
        mode: 'orbit',
        position: [0, 0.5, 266],
        target: [0, 0.2, 266.7],
      }),
    ).toBe('Quanh Mặt Trời')
    expect(
      suggestViewName({
        scale: 'galaxy',
        mode: 'orbit',
        position: [0, 420, 640],
        target: [0, 0, 0],
      }),
    ).toBe('Toàn cảnh thiên hà')
  })
  it('thời gian tương đối', () => {
    const now = 10_000_000_000
    expect(relativeTime(now - 30_000, now)).toBe('vừa xong')
    expect(relativeTime(now - 5 * 60_000, now)).toBe('5 phút trước')
    expect(relativeTime(now - 2 * 3_600_000, now)).toBe('2 giờ trước')
    expect(relativeTime(now - 3 * 86_400_000, now)).toBe('3 ngày trước')
  })
})

describe('file mẫu dùng cho kiểm thử trình duyệt', () => {
  it('v1 và v2 đều hợp lệ', async () => {
    const { readFileSync } = await import('node:fs')
    for (const name of ['cosmos-export.json', 'cosmos-export-v2.json']) {
      const r = parseExport(readFileSync(`tests/fixtures/${name}`, 'utf8'), DEFAULT_SETTINGS)
      expect(r.ok, name).toBe(true)
    }
    const v2 = parseExport(
      readFileSync('tests/fixtures/cosmos-export-v2.json', 'utf8'),
      DEFAULT_SETTINGS,
    )
    expect(v2.ok && v2.value.creations?.length).toBe(3)
  })
})
