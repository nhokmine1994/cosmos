import { useId, type ReactNode } from 'react'
import { t } from '@/i18n'

/** Ô nhập dùng trong Creation Studio (chỉ hiển thị, giá trị do nơi gọi giữ). */

export const BUTTON =
  'rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-white/80 transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent'
export const PRIMARY_BUTTON =
  'rounded-lg border border-sky-300/50 bg-sky-400/20 px-3 py-1.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-400/30 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40'
export const ICON_BUTTON =
  'rounded px-1.5 py-0.5 text-xs text-white/50 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent'
const LABEL = 'text-xs text-white/60'

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="mb-3 border-t border-white/10 pt-2">
      <legend className="pr-2 text-[11px] font-semibold tracking-[0.15em] text-white/45 uppercase">
        {title}
      </legend>
      <div className="flex flex-col gap-2">{children}</div>
    </fieldset>
  )
}

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  /** Thang log (giá trị trải nhiều bậc độ lớn: AU, độ sáng…). */
  log?: boolean
  step?: number
  format: (v: number) => string
  onChange: (v: number) => void
}

const STEPS = 1000

/** Thanh trượt có nhãn + giá trị; thang log đổi qua vị trí 0–1000. */
export function Slider({ label, value, min, max, log, step, format, onChange }: SliderProps) {
  const id = useId()
  const toPos = (v: number) =>
    log ? (Math.log(v / min) / Math.log(max / min)) * STEPS : ((v - min) / (max - min)) * STEPS
  const fromPos = (t: number) => {
    const v = log ? min * Math.pow(max / min, t / STEPS) : min + (max - min) * (t / STEPS)
    if (step) return Math.min(max, Math.max(min, Math.round(v / step) * step))
    // Giữ 3 chữ số có nghĩa: số đẹp, không trôi dấu phẩy động.
    return Number(v.toPrecision(3))
  }
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className={LABEL}>
          {label}
        </label>
        <span className="text-xs text-white/85 tabular-nums">{format(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={STEPS}
        step={1}
        value={Math.round(toPos(value))}
        onChange={(e) => onChange(fromPos(Number(e.target.value)))}
        className="h-4 w-full cursor-pointer accent-sky-400"
      />
    </div>
  )
}

interface ColorFieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  /** Màu chọn nhanh (vd. lớp phổ sao). */
  presets?: readonly { label: string; color: string }[]
}

export function ColorField({ label, value, onChange, presets }: ColorFieldProps) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className={`${LABEL} flex-1`}>
        {label}
      </label>
      {presets?.map((p) => (
        <button
          key={p.label}
          type="button"
          title={`${t('Lớp phổ', 'Spectral class')} ${p.label}`}
          aria-label={`${t('Màu lớp phổ', 'Spectral class colour')} ${p.label}`}
          onClick={() => onChange(p.color)}
          className="h-5 w-5 rounded-full border border-white/20 text-[9px] font-semibold text-black/60 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
          style={{ background: p.color }}
        >
          {p.label}
        </button>
      ))}
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-6 w-9 cursor-pointer rounded border border-white/20 bg-transparent"
      />
    </div>
  )
}

export function Toggle({
  label,
  checked,
  onChange,
  children,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
  children?: ReactNode
}) {
  return (
    <div className="flex items-center gap-2">
      <label className="flex flex-1 cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 accent-sky-400"
        />
        <span className="text-xs text-white/80">{label}</span>
      </label>
      {children}
    </div>
  )
}

interface ChoiceProps<T extends string> {
  label: string
  value: T
  options: readonly { id: T; label: string }[]
  onChange: (v: T) => void
}

/** Chọn một trong vài lựa chọn (nút bấm, gói dòng). */
export function Choice<T extends string>({ label, value, options, onChange }: ChoiceProps<T>) {
  return (
    <div role="radiogroup" aria-label={label}>
      <div className={`${LABEL} mb-1`}>{label}</div>
      <div className="flex flex-wrap gap-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={o.id === value}
            onClick={() => onChange(o.id)}
            className={`rounded-md border px-2 py-1 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none ${
              o.id === value
                ? 'border-sky-300/60 bg-sky-400/20 text-sky-100'
                : 'border-white/15 text-white/70 hover:bg-white/10'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function TextField({
  label,
  value,
  maxLength,
  onChange,
}: {
  label: string
  value: string
  maxLength: number
  onChange: (v: string) => void
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={`${LABEL} mb-1 block`}>
        {label}
      </label>
      <input
        id={id}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        // ESC trong ô nhập không đóng bảng / huỷ form.
        onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
        className="w-full rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-sm text-white focus:border-sky-300/60 focus:outline-none"
      />
    </div>
  )
}

export function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: readonly { id: string; label: string }[]
  onChange: (v: string) => void
}) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className={`${LABEL} flex-1`}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="max-w-[60%] rounded-lg border border-white/15 bg-black/60 px-2 py-1 text-xs text-white focus:border-sky-300/60 focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}
