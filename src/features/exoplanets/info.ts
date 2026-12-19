import { KIND_LABEL } from '@/features/objects/format'
import type { Searchable } from '@/features/objects/search'
import { formatAu, formatDays } from '@/features/solar-system/model/bodyInfo'
import { formatNumber, t } from '@/i18n'
import type { DataClass } from '@/types/celestial'
import { hasMeasuredColor, planetClassLabel } from './look'
import { EXO_SYSTEMS, getExoPlanet, getExoSystem, type ExoPlanet, type ExoSystem } from './model'

export interface ExoRow {
  label: string
  value: string
  dataClass: DataClass
}

/** Vùng có thể ở theo ánh sáng nhận được (so với Trái Đất): ước lượng thận trọng, và rìa trong. */
export function habitableZoneText(insolation: number): string {
  if (insolation < 0.25 || insolation > 1.5) return ''
  return insolation <= 1.1
    ? t('trong vùng có thể ở', 'in the habitable zone')
    : t('rìa trong vùng có thể ở', 'inner edge of the habitable zone')
}

/** 3 chữ số có nghĩa, không hiện số mũ. */
const sig = (v: number) =>
  formatNumber(v, { maximumSignificantDigits: 3, maximumFractionDigits: 20 })

export function planetCount(n: number): string {
  return t(`${n} hành tinh`, n === 1 ? '1 planet' : `${n} planets`)
}

export function exoName(id: string): string | undefined {
  return getExoPlanet(id)?.name ?? getExoSystem(id)?.name
}

export function exoSubtitle(id: string): string | undefined {
  const p = getExoPlanet(id)
  if (p)
    return `${planetClassLabel(p.look.class, p.radiusEarth)} · ${t('quanh', 'around')} ${getExoSystem(p.hostId)!.name}`
  const s = getExoSystem(id)
  return s && `${KIND_LABEL.star} · ${planetCount(s.planets.length)}`
}

export function exoStarRows(s: ExoSystem): ExoRow[] {
  const { star } = s
  return [
    {
      label: t('Hành tinh đã biết', 'Known planets'),
      value: s.planets.map((p) => p.letter).join(', '),
      dataClass: 'observed',
    },
    ...(star.spectralType
      ? [
          {
            label: t('Loại phổ', 'Spectral type'),
            value: star.spectralType,
            dataClass: 'observed' as const,
          },
        ]
      : []),
    {
      label: t('Nhiệt độ bề mặt', 'Surface temperature'),
      value: `${formatNumber(Math.round(star.teffK))} K`,
      dataClass: 'observed',
    },
    {
      label: t('Bán kính', 'Radius'),
      value: `${sig(star.radiusSolar)} R☉`,
      dataClass: 'derived',
    },
    { label: t('Khối lượng', 'Mass'), value: `${sig(star.massSolar)} M☉`, dataClass: 'derived' },
    {
      label: t('Độ sáng', 'Luminosity'),
      value: `${sig(star.luminositySolar)} L☉`,
      dataClass: 'derived',
    },
  ]
}

const METHOD: Record<string, () => string> = {
  Transit: () => t('đi qua trước sao', 'transit'),
  'Radial Velocity': () => t('sao rung lắc', 'radial velocity'),
  Imaging: () => t('chụp ảnh trực tiếp', 'direct imaging'),
}

function massRow(p: ExoPlanet): ExoRow[] {
  if (p.massEarth === null) return []
  const value = `${sig(p.massEarth)} M⊕`
  if (p.massKind === 'estimate')
    return [
      {
        label: t('Khối lượng', 'Mass'),
        value: `≈ ${value} (${t('ước tính từ bán kính', 'estimated from radius')})`,
        dataClass: 'derived',
      },
    ]
  return [
    {
      label: t('Khối lượng', 'Mass'),
      value: p.massKind === 'msini' ? `≥ ${value}` : value,
      dataClass: 'observed',
    },
  ]
}

export function exoPlanetRows(p: ExoPlanet): ExoRow[] {
  const imaged = p.ownTempK !== null
  const zone = habitableZoneText(p.insolation)
  return [
    {
      label: t('Một năm ở đây', 'Length of year'),
      value: `${imaged ? '≈ ' : ''}${formatDays(p.periodDays)}`,
      dataClass: imaged ? 'derived' : 'observed',
    },
    {
      label: t('Cách sao chủ', 'From its star'),
      value: formatAu(p.aAu),
      dataClass: imaged ? 'observed' : 'derived',
    },
    {
      label: t('Bán kính', 'Radius'),
      value: p.radiusEstimated
        ? `≈ ${sig(p.radiusEarth)} R⊕ (${t('ước tính từ khối lượng', 'estimated from mass')})`
        : `${sig(p.radiusEarth)} R⊕`,
      dataClass: p.radiusEstimated || imaged ? 'derived' : 'observed',
    },
    ...massRow(p),
    ...(p.e
      ? [
          {
            label: t('Độ lệch tâm', 'Eccentricity'),
            value: sig(p.e),
            dataClass: 'observed' as const,
          },
        ]
      : []),
    {
      label: t('Ánh sáng nhận được', 'Starlight received'),
      value: `${sig(p.insolation)} × ${t('Trái Đất', 'Earth')}${zone && ` · ${zone}`}`,
      dataClass: 'derived',
    },
    imaged
      ? {
          label: t('Nhiệt độ', 'Temperature'),
          value: `≈ ${formatNumber(p.ownTempK!)} K`,
          dataClass: 'observed',
        }
      : {
          label: t('Nhiệt độ cân bằng', 'Equilibrium temp.'),
          value: `≈ ${formatNumber(Math.round(p.equilibriumK))} K (${formatNumber(Math.round(p.equilibriumK - 273.15))} °C)`,
          dataClass: 'derived',
        },
    {
      label: t('Vị trí trên quỹ đạo', 'Orbital position'),
      value:
        p.conjunctionJd === null
          ? t('minh hoạ, chưa có giờ đo', 'illustrative, no timing data')
          : t('theo giờ đi qua đã đo', 'from measured timing'),
      dataClass: p.conjunctionJd === null ? 'simulated' : 'derived',
    },
    {
      label: t('Tìm ra', 'Discovered'),
      value: `${p.year} · ${METHOD[p.method]?.() ?? p.method}`,
      dataClass: 'observed',
    },
    {
      label: t('Màu, mây, bề mặt', 'Colour, clouds, surface'),
      value: hasMeasuredColor(p.id)
        ? t('tông xanh đã đo, chi tiết minh hoạ', 'blue tone measured, details illustrative')
        : t('minh hoạ', 'illustrative'),
      dataClass: 'simulated',
    },
  ]
}

/** Điểm đáng chú ý của từng hệ (khoá = `key` trong dữ liệu). */
const SYSTEM_NOTES: Record<string, () => string> = {
  proxima: () =>
    t(
      'Hệ hành tinh gần Mặt Trời nhất. Proxima b nhận lượng ánh sáng gần bằng hai phần ba Trái Đất, nhưng sao chủ thường bùng phát mạnh.',
      'The closest planetary system to the Sun. Proxima b receives about two thirds of Earth’s sunlight, but its star flares violently.',
    ),
  barnard: () =>
    t(
      'Ngôi sao đơn gần Mặt Trời nhất, có bốn hành tinh nhỏ hơn Trái Đất, xác nhận năm 2024–2025. Tất cả đều quá nóng để có nước lỏng.',
      'The closest single star to the Sun, with four planets smaller than Earth confirmed in 2024–2025. All are too hot for liquid water.',
    ),
  'eps-eri': () =>
    t(
      'Một ngôi sao trẻ gần Mặt Trời, có đĩa bụi và một hành tinh cỡ Sao Mộc.',
      'A young nearby star with a dust disc and a Jupiter-sized planet.',
    ),
  'trappist-1': () =>
    t(
      'Bảy hành tinh cỡ Trái Đất quanh một sao lùn đỏ rất nhỏ. Cả hệ nằm gọn bên trong quỹ đạo Sao Thuỷ; ba hành tinh e, f, g nằm trong vùng có thể ở.',
      'Seven Earth-sized planets around a tiny red dwarf. The whole system would fit inside Mercury’s orbit; planets e, f and g are in the habitable zone.',
    ),
  '55-cnc': () =>
    t(
      'Năm hành tinh quanh một sao giống Mặt Trời. Hành tinh e quay một vòng chưa tới 18 giờ, bề mặt nóng tới mức đá chảy.',
      'Five planets around a Sun-like star. Planet e completes an orbit in under 18 hours and is hot enough to melt rock.',
    ),
  'lhs-1140': () =>
    t(
      'LHS 1140 b nằm trong vùng có thể ở. Khối lượng riêng thấp cho thấy nó có thể chứa nhiều nước, chưa được xác nhận.',
      'LHS 1140 b lies in the habitable zone. Its low density suggests it may hold a lot of water, which is unconfirmed.',
    ),
  '51-peg': () =>
    t(
      '51 Pegasi b (1995) là hành tinh đầu tiên tìm thấy quanh một sao giống Mặt Trời, phát hiện được trao giải Nobel Vật lý 2019.',
      '51 Pegasi b (1995) was the first planet found around a Sun-like star, a discovery honoured with the 2019 Nobel Prize in Physics.',
    ),
  'hd-189733': () =>
    t(
      'Một trong ít hành tinh đã đo được màu: kính Hubble thấy nó xanh lam đậm. Màu đó do khí quyển, không phải đại dương.',
      'One of the few planets with a measured colour: Hubble saw it as deep blue. The colour comes from its atmosphere, not from oceans.',
    ),
  'toi-700': () =>
    t(
      'Bốn hành tinh quanh một sao lùn đỏ yên tĩnh; d và e có cỡ Trái Đất và nằm trong hoặc sát vùng có thể ở.',
      'Four planets around a quiet red dwarf; d and e are Earth-sized and in or near the habitable zone.',
    ),
  'k2-18': () =>
    t(
      'Kính James Webb tìm thấy metan và CO₂ trong khí quyển K2-18 b. Các tuyên bố về dấu hiệu sự sống ở đây vẫn đang tranh cãi.',
      'James Webb found methane and CO₂ in the atmosphere of K2-18 b. Claims of signs of life there remain disputed.',
    ),
  'hr-8799': () =>
    t(
      'Bốn hành tinh khổng lồ được chụp ảnh trực tiếp. Chúng còn trẻ nên vẫn nóng trên 1.000 K dù ở rất xa sao.',
      'Four giant planets photographed directly. They are young and still hotter than 1,000 K despite being far from their star.',
    ),
  'kepler-186': () =>
    t(
      'Kepler-186 f (2014) là hành tinh cỡ Trái Đất đầu tiên được tìm thấy trong vùng có thể ở của một sao khác.',
      'Kepler-186 f (2014) was the first Earth-sized planet found in the habitable zone of another star.',
    ),
  'wasp-12': () =>
    t(
      'WASP-12 b ở gần sao tới mức bị kéo méo, và quỹ đạo đang co dần vào sao. App vẽ nó hình cầu.',
      'WASP-12 b is so close to its star that it is stretched out of shape, and its orbit is slowly decaying. The app draws it as a sphere.',
    ),
  'kepler-452': () =>
    t(
      'Từng được gọi là "anh em họ" của Trái Đất: một năm dài 385 ngày quanh sao giống Mặt Trời.',
      'Once nicknamed Earth’s "cousin": a 385-day year around a Sun-like star.',
    ),
  'kepler-90': () =>
    t(
      'Tám hành tinh, bằng Hệ Mặt Trời. Hành tinh i được tìm ra năm 2017 nhờ mạng nơ-ron dò dữ liệu kính Kepler.',
      'Eight planets, as many as the Solar System. Planet i was found in 2017 by a neural network searching Kepler data.',
    ),
}

const ILLUSTRATION = () =>
  t(
    'Quỹ đạo và kích thước theo số liệu của NASA Exoplanet Archive. Màu sắc, mây, bề mặt và hướng nghiêng của quỹ đạo là minh hoạ: chưa ai chụp được bề mặt các hành tinh này.',
    'Orbits and sizes follow NASA Exoplanet Archive data. Colours, clouds, surfaces and the tilt of the orbits are illustrative: nobody has imaged the surface of these planets.',
  )

const DISPUTED = () =>
  t('Các nhà thiên văn còn tranh cãi về hành tinh này.', 'Astronomers still debate this planet.')

export function exoStarDescription(s: ExoSystem): string {
  const companions =
    s.starCount > 1
      ? t(
          ` Đây là hệ ${s.starCount} sao; app chỉ vẽ sao có các hành tinh này.`,
          ` This is a system of ${s.starCount} stars; the app only draws the one hosting these planets.`,
        )
      : ''
  return `${SYSTEM_NOTES[s.key]?.() ?? ''}${companions} ${ILLUSTRATION()}`.trim()
}

export function exoPlanetDescription(p: ExoPlanet): string {
  const { key } = getExoSystem(p.hostId)!
  // Ghi chú của hệ nói về chính hành tinh này khi hệ chỉ có một hành tinh.
  const note = getExoSystem(p.hostId)!.planets.length === 1 ? SYSTEM_NOTES[key]?.() : undefined
  return [p.disputed ? DISPUTED() : '', note ?? '', ILLUSTRATION()].filter(Boolean).join(' ')
}

export const exoIllustrationNote = ILLUSTRATION

/** Tên khác hay gặp, ngoài tên trong Archive. */
const EXTRA_ALIASES: Record<string, string[]> = {
  'exo-51-peg-b': ['Dimidium'],
  'exo-55-cnc-e': ['Janssen'],
  'exo-eps-eri-b': ['AEgir'],
  'exo-55-cnc': ['Copernicus', '55 Cnc'],
  'exo-51-peg': ['Helvetios', '51 Peg'],
}

const TYPE_WORDS = ['hành tinh xa', 'hệ hành tinh', 'ngoại hành tinh', 'exoplanet']

/** Mục tìm kiếm: hành tinh, và sao chưa có mục riêng ở nơi khác. */
export function exoSearchables(): Searchable[] {
  return EXO_SYSTEMS.flatMap((s) => [
    ...(s.standalone
      ? [
          {
            id: s.id,
            name: s.name,
            aliases: [s.archiveName, ...(EXTRA_ALIASES[s.id] ?? [])],
            typeLabels: ['sao', 'star', ...TYPE_WORDS],
            prominence: 0.6,
          },
        ]
      : []),
    ...s.planets.map((p) => ({
      id: p.id,
      name: p.name,
      aliases: [p.archiveName, ...(EXTRA_ALIASES[p.id] ?? [])],
      typeLabels: ['hành tinh', 'planet', ...TYPE_WORDS],
      prominence: 0.2,
    })),
  ])
}
