import { InspectorPanel, type InspectorRow } from '@/components/panels/InspectorPanel'
import { formatLightYears } from '@/features/objects'
import { distanceLy } from '@/features/objects/coordinates'
import { absoluteG, teffFromBpRp, type NamedGaiaStar } from '@/features/nearby-stars'
import { formatNumber, t } from '@/i18n'
import { useCameraDistanceLy, useInspectorChrome } from './inspectorHooks'
import { gaiaSubtitle } from './objectInfo'

/** Inspector cho sao lân cận có tên từ Gaia DR3: giá trị đo (Observed) và suy ra (Derived). */
export function GaiaInspector({ star }: { star: NamedGaiaStar }) {
  const chrome = useInspectorChrome(star.id, star.name)
  const cameraLy = useCameraDistanceLy(star.position)
  const rows: InspectorRow[] = [
    {
      label: t('Cách Mặt Trời', 'From the Sun'),
      value: formatLightYears(star.distanceLy),
      dataClass: 'derived',
    },
    {
      label: t('Thị sai', 'Parallax'),
      value: `${formatNumber(star.parallax, { maximumFractionDigits: 2 })} mas`,
      dataClass: 'observed',
    },
    {
      label: t('Cách camera', 'From camera'),
      value: cameraLy === null ? '…' : formatLightYears(cameraLy),
    },
    {
      label: t('Cách tâm thiên hà', 'From galactic centre'),
      value: formatLightYears(distanceLy(star.position, [0, 0, 0])),
      dataClass: 'derived',
    },
    {
      label: t('Toạ độ thiên hà', 'Galactic coordinates'),
      value: `l ${star.l.toFixed(2)}°, b ${star.b.toFixed(2)}°`,
      dataClass: 'observed',
    },
    {
      label: t('Cấp sao G (Gaia)', 'Gaia G magnitude'),
      value: formatNumber(star.g, { maximumFractionDigits: 2 }),
      dataClass: 'observed',
    },
    {
      label: t('Cấp sao tuyệt đối G', 'Absolute G magnitude'),
      value: formatNumber(absoluteG(star), { maximumFractionDigits: 2 }),
      dataClass: 'derived',
    },
    ...(star.bpRp === null
      ? []
      : [
          {
            label: t('Màu BP−RP', 'BP−RP colour'),
            value: formatNumber(star.bpRp, { maximumFractionDigits: 2 }),
            dataClass: 'observed' as const,
          },
          {
            label: t('Nhiệt độ ước tính', 'Estimated temperature'),
            value: `≈ ${formatNumber(Math.round(teffFromBpRp(star.bpRp) / 10) * 10)} K`,
            dataClass: 'derived' as const,
          },
        ]),
    { label: t('Mã Gaia DR3', 'Gaia DR3 ID'), value: star.sourceId, dataClass: 'observed' },
  ]
  return (
    <InspectorPanel
      {...chrome}
      name={star.name}
      subtitle={gaiaSubtitle(star)}
      rows={rows}
      description={t(
        'Vị trí và độ sáng đo bởi tàu Gaia (ESA). Khoảng cách = 1/thị sai; nhiệt độ ước tính từ màu BP−RP, giả định sao dãy chính.',
        'Position and brightness measured by ESA’s Gaia spacecraft. Distance = 1/parallax; temperature estimated from BP−RP colour, assuming a main-sequence star.',
      )}
    />
  )
}
