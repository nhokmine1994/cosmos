import { LayersPanel } from '@/components/panels/LayersPanel'
import { useAppStore } from '@/stores/useAppStore'
import { useUiStore } from '@/stores/useUiStore'
import type { LayerId } from '@/types/app'

const LAYER_TEXT: { id: LayerId; label: string; hint: string }[] = [
  { id: 'stars', label: 'Sao', hint: 'Sao của thiên hà, bầu trời nền và sao trong danh mục.' },
  { id: 'nebulae', label: 'Tinh vân', hint: 'Đám tinh vân mô phỏng và tinh vân trong danh mục.' },
  { id: 'blackHoles', label: 'Lỗ đen', hint: 'Sagittarius A* và lỗ đen khối lượng sao.' },
  { id: 'labels', label: 'Nhãn tên', hint: 'Tên thiên thể hiện khi lại gần.' },
  {
    id: 'grid',
    label: 'Lưới',
    hint: 'Lưới cực trên mặt phẳng thiên hà, mỗi vòng 5.000 năm ánh sáng.',
  },
  { id: 'orbits', label: 'Quỹ đạo', hint: 'Quỹ đạo hành tinh và vệ tinh trong Hệ Mặt Trời.' },
]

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
      layers={LAYER_TEXT.map((l) => ({
        ...l,
        checked: layers[l.id],
        onChange: (visible: boolean) => setLayer(l.id, visible),
      }))}
    />
  )
}
