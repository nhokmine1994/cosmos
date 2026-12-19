import { LayersPanel } from '@/components/panels/LayersPanel'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'
import type { LayerId } from '@/types/app'
import { t } from '@/i18n'

function layerText(): { id: LayerId; label: string; hint: string }[] {
  return [
    {
      id: 'stars',
      label: t('Sao', 'Stars'),
      hint: t(
        'Sao của thiên hà, bầu trời nền và sao trong danh mục.',
        'Galaxy stars, the background sky and catalog stars.',
      ),
    },
    {
      id: 'nearbyStars',
      label: t('Sao lân cận (Gaia)', 'Nearby stars (Gaia)'),
      hint: t(
        'Sao thật trong bán kính 65 năm ánh sáng quanh Mặt Trời, theo Gaia DR3.',
        'Real stars within 65 light-years of the Sun, from Gaia DR3.',
      ),
    },
    {
      id: 'exoplanets',
      label: t('Hệ hành tinh xa', 'Exoplanet systems'),
      hint: t(
        'Sao có hành tinh thật ngoài Hệ Mặt Trời, theo NASA Exoplanet Archive.',
        'Stars with real planets beyond the Solar System, from the NASA Exoplanet Archive.',
      ),
    },
    {
      id: 'nebulae',
      label: t('Tinh vân', 'Nebulae'),
      hint: t(
        'Đám tinh vân mô phỏng và tinh vân trong danh mục.',
        'Simulated nebula clouds and catalog nebulae.',
      ),
    },
    {
      id: 'blackHoles',
      label: t('Lỗ đen', 'Black holes'),
      hint: t(
        'Sagittarius A* và lỗ đen khối lượng sao.',
        'Sagittarius A* and stellar-mass black holes.',
      ),
    },
    {
      id: 'labels',
      label: t('Nhãn tên', 'Labels'),
      hint: t('Tên thiên thể hiện khi lại gần.', 'Object names appear as you get close.'),
    },
    {
      id: 'grid',
      label: t('Lưới', 'Grid'),
      hint: t(
        'Lưới cực trên mặt phẳng thiên hà, mỗi vòng 5.000 năm ánh sáng.',
        'Polar grid on the galactic plane, one ring every 5,000 light-years.',
      ),
    },
    {
      id: 'orbits',
      label: t('Quỹ đạo', 'Orbits'),
      hint: t(
        'Quỹ đạo hành tinh và vệ tinh trong hệ sao đang xem.',
        'Orbits of planets and moons in the star system you are viewing.',
      ),
    },
  ]
}

/** Ghép bảng Layers với store: tắt/bật có hiệu lực ngay ở frame kế tiếp. */
export function AppLayersPanel() {
  const layers = useAppStore((s) => s.settings.layers)
  const setLayer = useAppStore((s) => s.setLayer)
  const reset = useAppStore((s) => s.resetLayers)
  const close = useUiStore((s) => s.closePanel)
  return (
    <LayersPanel
      onClose={close}
      onReset={reset}
      layers={layerText().map((l) => ({
        ...l,
        checked: layers[l.id],
        onChange: (visible: boolean) => setLayer(l.id, visible),
      }))}
    />
  )
}
