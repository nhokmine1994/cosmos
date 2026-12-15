import { FloatingToolbar } from '@/components/toolbar/FloatingToolbar'
import { HideUiIcon } from '@/components/toolbar/icons'
import { ToolbarButton } from '@/components/toolbar/ToolbarButton'
import { useUiStore } from '@/stores/useUiStore'

/** Các nút của toolbar trong Galaxy Explorer (ghép hành động; component toolbar chỉ hiển thị). */
export function AppToolbar() {
  const hideUi = useUiStore((s) => s.setUiHidden)

  return (
    <FloatingToolbar>
      <ToolbarButton
        icon={<HideUiIcon />}
        label="Ẩn giao diện"
        shortcut="H"
        onClick={() => hideUi(true)}
      />
    </FloatingToolbar>
  )
}
