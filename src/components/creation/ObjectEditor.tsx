import {
  LIMITS,
  STAR_COLOR_PRESETS,
  SURFACE_LABEL,
  SURFACES,
} from '@/features/creation/model/limits'
import type { CreatedPlanet, CreatedStar, SurfaceType } from '@/types/creation'
import {
  BUTTON,
  Choice,
  ColorField,
  PRIMARY_BUTTON,
  Section,
  SelectField,
  Slider,
  TextField,
  Toggle,
} from './fields'
import { locale, t } from '@/i18n'

const fmt = (v: number, digits = 2) =>
  v.toLocaleString(locale(), { maximumFractionDigits: digits, minimumFractionDigits: 0 })
const fmtLy = (ly: number) =>
  ly >= 1000
    ? `${fmt(ly / 1000, 1)} ${t('nghìn ly', 'thousand ly')}`
    : `${fmt(ly, ly < 10 ? 1 : 0)} ly`
const fmtHours = (h: number) =>
  Math.abs(h) >= 48 ? `${fmt(h / 24, 1)} ${t('ngày', 'days')}` : `${fmt(h, 1)} ${t('giờ', 'h')}`

interface FrameProps {
  mode: 'create' | 'edit'
  /** Lý do chưa ghi được (vị trí / quỹ đạo không hợp lệ). */
  error: string | null
  onConfirm: () => void
  onCancel: () => void
  onReset: () => void
}

/** Chân form: lỗi + Huỷ / Đặt lại / Tạo (Lưu). */
function Footer({ mode, error, onConfirm, onCancel, onReset }: FrameProps) {
  return (
    <div className="sticky bottom-0 -mx-1 bg-black/80 px-1 pt-2 pb-0.5">
      {error && (
        <p role="alert" className="mb-2 text-xs text-amber-200">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="button" className={BUTTON} onClick={onCancel}>
          {t('Huỷ', 'Cancel')}
        </button>
        <button
          type="button"
          className={BUTTON}
          onClick={onReset}
          title={t('Về giá trị lúc mở form', 'Back to the values when the form opened')}
        >
          {t('Đặt lại', 'Reset')}
        </button>
        <button
          type="button"
          className={`${PRIMARY_BUTTON} ml-auto`}
          onClick={onConfirm}
          disabled={!!error}
        >
          {mode === 'create' ? t('Tạo', 'Create') : t('Lưu', 'Save')}
        </button>
      </div>
    </div>
  )
}

interface PlanetEditorProps extends FrameProps {
  planet: CreatedPlanet
  hosts: readonly { id: string; label: string }[]
  /** Chu kỳ quỹ đạo (đã định dạng) theo khối lượng sao chủ. */
  periodLabel: string
  onChange: (patch: Partial<CreatedPlanet>) => void
  onHostChange: (hostId: string) => void
}

/** Form hành tinh: vị trí (sao chủ, quỹ đạo) → hình thức → thông số. */
export function PlanetEditor(p: PlanetEditorProps) {
  const { planet } = p
  const orbit = (patch: Partial<CreatedPlanet['orbit']>) =>
    p.onChange({ orbit: { ...planet.orbit, ...patch } })
  const retrograde = planet.dayHours < 0
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!p.error) p.onConfirm()
      }}
    >
      <TextField
        label={t('Tên', 'Name')}
        value={planet.name}
        maxLength={LIMITS.nameMax}
        onChange={(name) => p.onChange({ name })}
      />
      <Section title={t('Vị trí', 'Position')}>
        <SelectField
          label={t('Quay quanh', 'Orbits')}
          value={planet.hostId}
          options={p.hosts}
          onChange={p.onHostChange}
        />
        <Slider
          label={t('Bán trục lớn', 'Semi-major axis')}
          value={planet.orbit.aAu}
          min={LIMITS.aAu[0]}
          max={LIMITS.aAu[1]}
          log
          format={(v) => `${fmt(v, v < 1 ? 3 : 2)} AU`}
          onChange={(aAu) => orbit({ aAu })}
        />
        <Slider
          label={t('Độ dẹt quỹ đạo', 'Eccentricity')}
          value={planet.orbit.e}
          min={LIMITS.e[0]}
          max={LIMITS.e[1]}
          step={0.01}
          format={(v) => fmt(v)}
          onChange={(e) => orbit({ e })}
        />
        <Slider
          label={t('Độ nghiêng', 'Inclination')}
          value={planet.orbit.iDeg}
          min={LIMITS.iDeg[0]}
          max={LIMITS.iDeg[1]}
          step={0.5}
          format={(v) => `${fmt(v, 1)}°`}
          onChange={(iDeg) => orbit({ iDeg })}
        />
        <Slider
          label={t('Vị trí trên quỹ đạo', 'Position on orbit')}
          value={planet.orbit.phaseDeg}
          min={0}
          max={360}
          step={1}
          format={(v) => `${fmt(v, 0)}°`}
          onChange={(phaseDeg) => orbit({ phaseDeg })}
        />
        <p className="text-[11px] text-white/45">
          {t('Chu kỳ quỹ đạo', 'Orbital period')}: {p.periodLabel}
        </p>
      </Section>
      <Section title={t('Hình thức', 'Appearance')}>
        <Slider
          label={t('Kích thước', 'Size')}
          value={planet.radiusEarth}
          min={LIMITS.radiusEarth[0]}
          max={LIMITS.radiusEarth[1]}
          log
          format={(v) => `${fmt(v)} R⊕`}
          onChange={(radiusEarth) => p.onChange({ radiusEarth })}
        />
        <Choice<SurfaceType>
          label={t('Bề mặt', 'Surface')}
          value={planet.surface}
          options={SURFACES.map((id) => ({ id, label: SURFACE_LABEL[id] }))}
          onChange={(surface) => p.onChange({ surface })}
        />
        <ColorField
          label={t('Màu', 'Colour')}
          value={planet.color}
          onChange={(color) => p.onChange({ color })}
        />
        <Toggle
          label={t('Khí quyển', 'Atmosphere')}
          checked={planet.atmosphere}
          onChange={(atmosphere) => p.onChange({ atmosphere })}
        >
          {planet.atmosphere && (
            <input
              type="color"
              aria-label={t('Màu khí quyển', 'Atmosphere colour')}
              value={planet.atmosphereColor}
              onChange={(e) => p.onChange({ atmosphereColor: e.target.value })}
              className="h-6 w-9 cursor-pointer rounded border border-white/20 bg-transparent"
            />
          )}
        </Toggle>
        <Toggle
          label={t('Vành đai', 'Rings')}
          checked={planet.rings}
          onChange={(rings) => p.onChange({ rings })}
        />
      </Section>
      <Section title={t('Thông số', 'Properties')}>
        <Slider
          label={t('Vệ tinh', 'Moons')}
          value={planet.moons}
          min={LIMITS.moons[0]}
          max={LIMITS.moons[1]}
          step={1}
          format={(v) => fmt(v, 0)}
          onChange={(moons) => p.onChange({ moons })}
        />
        <Slider
          label={t('Chu kỳ tự quay', 'Rotation period')}
          value={Math.abs(planet.dayHours)}
          min={LIMITS.dayHours[0]}
          max={LIMITS.dayHours[1]}
          log
          format={fmtHours}
          onChange={(h) => p.onChange({ dayHours: retrograde ? -h : h })}
        />
        <Toggle
          label={t('Quay ngược', 'Retrograde')}
          checked={retrograde}
          onChange={(r) => p.onChange({ dayHours: (r ? -1 : 1) * Math.abs(planet.dayHours) })}
        />
      </Section>
      <Footer {...p} />
    </form>
  )
}

interface StarEditorProps extends FrameProps {
  star: CreatedStar
  /** Khoảng cách đặt từ camera (ly); null = giữ vị trí hiện tại (sửa). */
  distanceLy: number | null
  /** Tạo sao: số hành tinh sinh kèm; sửa: null (số hiện có ở `planetsLabel`). */
  planetCount: number | null
  planetsLabel: string
  onChange: (patch: Partial<CreatedStar>) => void
  onDistanceChange: (ly: number) => void
  /** Đặt lại tia theo hướng nhìn hiện tại của camera. */
  onAimAtView: () => void
  onPlanetCountChange: (n: number) => void
}

/** Form ngôi sao: vị trí (theo hướng nhìn) → hình thức → số hành tinh đi kèm. */
export function StarEditor(p: StarEditorProps) {
  const { star } = p
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!p.error) p.onConfirm()
      }}
    >
      <TextField
        label={t('Tên', 'Name')}
        value={star.name}
        maxLength={LIMITS.nameMax}
        onChange={(name) => p.onChange({ name })}
      />
      <Section title={t('Vị trí', 'Position')}>
        {p.distanceLy === null ? (
          <p className="text-xs text-white/55">
            {t('Giữ vị trí hiện tại.', 'Keeps its current position.')}
          </p>
        ) : (
          <Slider
            label={t('Cách camera (theo hướng nhìn)', 'Distance from camera (along view)')}
            value={p.distanceLy}
            min={LIMITS.placeLy[0]}
            max={LIMITS.placeLy[1]}
            log
            format={fmtLy}
            onChange={p.onDistanceChange}
          />
        )}
        <button type="button" className={BUTTON} onClick={p.onAimAtView}>
          {p.distanceLy === null
            ? t('Dời tới hướng nhìn hiện tại', 'Move to current view direction')
            : t('Lấy lại hướng nhìn hiện tại', 'Re-aim at current view direction')}
        </button>
      </Section>
      <Section title={t('Hình thức', 'Appearance')}>
        <Slider
          label={t('Kích thước', 'Size')}
          value={star.radiusSolar}
          min={LIMITS.radiusSolar[0]}
          max={LIMITS.radiusSolar[1]}
          log
          format={(v) => `${fmt(v)} R☉`}
          onChange={(radiusSolar) => p.onChange({ radiusSolar })}
        />
        <ColorField
          label={t('Màu', 'Colour')}
          value={star.color}
          presets={STAR_COLOR_PRESETS}
          onChange={(color) => p.onChange({ color })}
        />
        <Slider
          label={t('Độ sáng', 'Luminosity')}
          value={star.luminosity}
          min={LIMITS.luminosity[0]}
          max={LIMITS.luminosity[1]}
          log
          format={(v) => `${fmt(v, v < 1 ? 3 : 1)} L☉`}
          onChange={(luminosity) => p.onChange({ luminosity })}
        />
        <Slider
          label={t('Hiệu ứng phát sáng', 'Glow effect')}
          value={star.glow}
          min={0}
          max={1}
          step={0.05}
          format={(v) => `${fmt(v * 100, 0)}%`}
          onChange={(glow) => p.onChange({ glow })}
        />
      </Section>
      <Section title={t('Hành tinh đi kèm', 'Planets')}>
        {p.planetCount === null ? (
          <p className="text-xs text-white/55">{p.planetsLabel}</p>
        ) : (
          <Slider
            label={t('Số hành tinh', 'Number of planets')}
            value={p.planetCount}
            min={LIMITS.planetCount[0]}
            max={LIMITS.planetCount[1]}
            step={1}
            format={(v) => fmt(v, 0)}
            onChange={p.onPlanetCountChange}
          />
        )}
      </Section>
      <Footer {...p} />
    </form>
  )
}
