import { DEFAULT_SETTINGS, useAppStore } from '@/stores/useAppStore'
import { useCreationStore } from '@/stores/useCreationStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { applySession, captureSession } from './session'
import {
  EXPORT_FORMAT,
  EXPORT_VERSION,
  IMPORT_MAX_BYTES,
  parseExport,
  type ExportFile,
  type ParseResult,
} from './snapshot'
import { t } from '@/i18n'

/** Gom cài đặt, thư viện, đối tượng tự tạo và phiên hiện tại thành file xuất. */
export function buildExport(): ExportFile | null {
  const session = captureSession()
  if (!session) return null
  const { bookmarks, searchHistory, views } = useLibraryStore.getState()
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    settings: { ...useAppStore.getState().settings, timeScale: DEFAULT_SETTINGS.timeScale },
    library: { bookmarks, searchHistory, views },
    session,
    creations: [...useCreationStore.getState().objects],
  }
}

/** Tên file theo giờ địa phương: cosmos-2026-12-16-0930.json */
export function exportFileName(date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `cosmos-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}.json`
}

/** Tải file xuống máy (không gửi đi đâu). */
export function downloadExport(data: ExportFile) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = exportFileName()
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1_000)
}

/** Đọc + kiểm tra file người dùng chọn. */
export async function readImportFile(file: File): Promise<ParseResult<ExportFile>> {
  if (file.size > IMPORT_MAX_BYTES)
    return { ok: false, error: t('File quá lớn.', 'File too large.') }
  return parseExport(await file.text(), DEFAULT_SETTINGS)
}

/**
 * Áp dụng file đã kiểm tra: thay cài đặt và thư viện, thay đối tượng tự tạo (một bước hoàn tác
 * được), rồi khôi phục phiên — sau cùng, để camera vào được hệ của sao tự tạo trong file.
 */
export function applyImport(data: ExportFile) {
  useAppStore.getState().updateSettings(data.settings)
  useLibraryStore.getState().replaceLibrary(data.library)
  if (data.creations) {
    const creation = useCreationStore.getState()
    creation.setDraft(null)
    creation.replaceAll(data.creations, t('Nhập file', 'Import file'))
  }
  applySession(data.session)
}
