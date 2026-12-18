import { t } from '@/i18n'

export interface KeyBindingRow {
  id: string
  label: string
  group: 'camera' | 'ui'
  keyLabel: string
  isDefault: boolean
}

interface KeyBindingsEditorProps {
  rows: KeyBindingRow[]
  capturingId: string | null
  onCapture: (id: string | null) => void
  onReset: () => void
}

/** Danh sách phím tắt: bấm vào một phím rồi nhấn phím mới để gán (ESC huỷ). */
export function KeyBindingsEditor({
  rows,
  capturingId,
  onCapture,
  onReset,
}: KeyBindingsEditorProps) {
  const groups: { id: KeyBindingRow['group']; title: string }[] = [
    { id: 'camera', title: t('Camera', 'Camera') },
    { id: 'ui', title: t('Giao diện', 'Interface') },
  ]
  const allDefault = rows.every((r) => r.isDefault)
  return (
    <section
      className="mt-4 border-t border-white/10 pt-3"
      aria-label={t('Phím tắt', 'Keyboard shortcuts')}
    >
      <div className="mb-1 flex items-center justify-between">
        <h3 className="text-white/70">{t('Phím tắt', 'Keyboard shortcuts')}</h3>
        <button
          type="button"
          onClick={onReset}
          disabled={allDefault}
          className="rounded px-2 py-1 text-xs text-sky-300 hover:bg-white/10 disabled:text-white/30 disabled:hover:bg-transparent"
        >
          {t('Khôi phục mặc định', 'Reset to defaults')}
        </button>
      </div>
      <p className="mb-2 text-[11px] text-white/45">
        {t(
          'Bấm vào phím rồi nhấn phím mới. Trùng phím thì hai mục đổi chỗ cho nhau. ESC luôn dùng để đóng.',
          'Click a key, then press the new one. A key already in use swaps places. ESC always closes.',
        )}
      </p>
      {groups.map((g) => (
        <div key={g.id} className="mb-2">
          <h4 className="mb-1 text-[11px] tracking-wide text-white/40 uppercase">{g.title}</h4>
          <ul className="flex flex-col">
            {rows
              .filter((r) => r.group === g.id)
              .map((r) => {
                const capturing = capturingId === r.id
                return (
                  <li key={r.id} className="flex items-center justify-between gap-2 py-0.5">
                    <span className="text-xs text-white/75">{r.label}</span>
                    <button
                      type="button"
                      aria-label={`${r.label}: ${r.keyLabel}`}
                      aria-pressed={capturing}
                      onClick={() => onCapture(capturing ? null : r.id)}
                      className={`min-w-14 shrink-0 rounded border px-2 py-1 font-mono text-xs focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none ${
                        capturing
                          ? 'animate-pulse border-sky-300 bg-sky-400/20 text-sky-100'
                          : r.isDefault
                            ? 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                            : 'border-amber-300/50 bg-amber-300/10 text-amber-100 hover:bg-amber-300/20'
                      }`}
                    >
                      {capturing ? t('Nhấn phím…', 'Press a key…') : r.keyLabel}
                    </button>
                  </li>
                )
              })}
          </ul>
        </div>
      ))}
    </section>
  )
}
