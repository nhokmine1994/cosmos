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

const fmt = (v: number, digits = 2) =>
  v.toLocaleString('vi-VN', { maximumFractionDigits: digits, minimumFractionDigits: 0 })
const fmtLy = (ly: number) =>
  ly >= 1000 ? `${fmt(ly / 1000, 1)} nghìn ly` : `${fmt(ly, ly < 10 ? 1 : 0)} ly`
const fmtHours = (h: number) => (Math.abs(h) >= 48 ? `${fmt(h / 24, 1)} ngày` : `${fmt(h, 1)} giờ`)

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
          Huỷ
        </button>
        <button type="button" className={BUTTON} onClick={onReset} title="Về giá trị lúc mở form">
          Đặt lại
        </button>
        <button
          type="button"
          className={`${PRIMARY_BUTTON} ml-auto`}
          onClick={onConfirm}
          disabled={!!error}
        >
          {mode === 'create' ? 'Tạo' : 'Lưu'}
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
        label="Tên"
        value={planet.name}
        maxLength={LIMITS.nameMax}
        onChange={(name) => p.onChange({ name })}
      />
      <Section title="Vị trí">
        <SelectField
          label="Quay quanh"
          value={planet.hostId}
          options={p.hosts}
          onChange={p.onHostChange}
        />
        <Slider
          label="Bán trục lớn"
          value={planet.orbit.aAu}
          min={LIMITS.aAu[0]}
          max={LIMITS.aAu[1]}
          log
          format={(v) => `${fmt(v, v < 1 ? 3 : 2)} AU`}
          onChange={(aAu) => orbit({ aAu })}
        />
        <Slider
          label="Độ dẹt quỹ đạo"
          value={planet.orbit.e}
          min={LIMITS.e[0]}
          max={LIMITS.e[1]}
          step={0.01}
          format={(v) => fmt(v)}
          onChange={(e) => orbit({ e })}
        />
        <Slider
          label="Độ nghiêng"
          value={planet.orbit.iDeg}
          min={LIMITS.iDeg[0]}
          max={LIMITS.iDeg[1]}
          step={0.5}
          format={(v) => `${fmt(v, 1)}°`}
          onChange={(iDeg) => orbit({ iDeg })}
        />
        <Slider
          label="Vị trí trên quỹ đạo"
          value={planet.orbit.phaseDeg}
          min={0}
          max={360}
          step={1}
          format={(v) => `${fmt(v, 0)}°`}
          onChange={(phaseDeg) => orbit({ phaseDeg })}
        />
        <p className="text-[11px] text-white/45">Chu kỳ quỹ đạo: {p.periodLabel}</p>
      </Section>
      <Section title="Hình thức">
        <Slider
          label="Kích thước"
          value={planet.radiusEarth}
          min={LIMITS.radiusEarth[0]}
          max={LIMITS.radiusEarth[1]}
          log
          format={(v) => `${fmt(v)} R⊕`}
          onChange={(radiusEarth) => p.onChange({ radiusEarth })}
        />
        <Choice<SurfaceType>
          label="Bề mặt"
          value={planet.surface}
          options={SURFACES.map((id) => ({ id, label: SURFACE_LABEL[id] }))}
          onChange={(surface) => p.onChange({ surface })}
        />
        <ColorField label="Màu" value={planet.color} onChange={(color) => p.onChange({ color })} />
        <Toggle
          label="Khí quyển"
          checked={planet.atmosphere}
          onChange={(atmosphere) => p.onChange({ atmosphere })}
        >
          {planet.atmosphere && (
            <input
              type="color"
              aria-label="Màu khí quyển"
              value={planet.atmosphereColor}
              onChange={(e) => p.onChange({ atmosphereColor: e.target.value })}
              className="h-6 w-9 cursor-pointer rounded border border-white/20 bg-transparent"
            />
          )}
        </Toggle>
        <Toggle
          label="Vành đai"
          checked={planet.rings}
          onChange={(rings) => p.onChange({ rings })}
        />
      </Section>
      <Section title="Thông số">
        <Slider
          label="Vệ tinh"
          value={planet.moons}
          min={LIMITS.moons[0]}
          max={LIMITS.moons[1]}
          step={1}
          format={(v) => fmt(v, 0)}
          onChange={(moons) => p.onChange({ moons })}
        />
        <Slider
          label="Chu kỳ tự quay"
          value={Math.abs(planet.dayHours)}
          min={LIMITS.dayHours[0]}
          max={LIMITS.dayHours[1]}
          log
          format={fmtHours}
          onChange={(h) => p.onChange({ dayHours: retrograde ? -h : h })}
        />
        <Toggle
          label="Quay ngược"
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
        label="Tên"
        value={star.name}
        maxLength={LIMITS.nameMax}
        onChange={(name) => p.onChange({ name })}
      />
      <Section title="Vị trí">
        {p.distanceLy === null ? (
          <p className="text-xs text-white/55">Giữ vị trí hiện tại.</p>
        ) : (
          <Slider
            label="Cách camera (theo hướng nhìn)"
            value={p.distanceLy}
            min={LIMITS.placeLy[0]}
            max={LIMITS.placeLy[1]}
            log
            format={fmtLy}
            onChange={p.onDistanceChange}
          />
        )}
        <button type="button" className={BUTTON} onClick={p.onAimAtView}>
          {p.distanceLy === null ? 'Dời tới hướng nhìn hiện tại' : 'Lấy lại hướng nhìn hiện tại'}
        </button>
      </Section>
      <Section title="Hình thức">
        <Slider
          label="Kích thước"
          value={star.radiusSolar}
          min={LIMITS.radiusSolar[0]}
          max={LIMITS.radiusSolar[1]}
          log
          format={(v) => `${fmt(v)} R☉`}
          onChange={(radiusSolar) => p.onChange({ radiusSolar })}
        />
        <ColorField
          label="Màu"
          value={star.color}
          presets={STAR_COLOR_PRESETS}
          onChange={(color) => p.onChange({ color })}
        />
        <Slider
          label="Độ sáng"
          value={star.luminosity}
          min={LIMITS.luminosity[0]}
          max={LIMITS.luminosity[1]}
          log
          format={(v) => `${fmt(v, v < 1 ? 3 : 1)} L☉`}
          onChange={(luminosity) => p.onChange({ luminosity })}
        />
        <Slider
          label="Hiệu ứng phát sáng"
          value={star.glow}
          min={0}
          max={1}
          step={0.05}
          format={(v) => `${fmt(v * 100, 0)}%`}
          onChange={(glow) => p.onChange({ glow })}
        />
      </Section>
      <Section title="Hành tinh đi kèm">
        {p.planetCount === null ? (
          <p className="text-xs text-white/55">{p.planetsLabel}</p>
        ) : (
          <Slider
            label="Số hành tinh"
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
