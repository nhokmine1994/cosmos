import type { ReactNode } from 'react'
import { useUiStore } from '@/stores/useUiStore'
import { CollapseIcon, ExpandIcon } from './icons'
import { ToolbarButton } from './ToolbarButton'

interface FloatingToolbarProps {
  children: ReactNode
}

/**
 * Thanh công cụ nổi cạnh trái (spec §5.1): chỉ icon, tooltip khi di chuột, thu gọn hoàn toàn
 * thành một tab nhỏ. Trạng thái thu gọn được lưu.
 */
export function FloatingToolbar({ children }: FloatingToolbarProps) {
  const collapsed = useUiStore((s) => s.toolbarCollapsed)
  const setCollapsed = useUiStore((s) => s.setToolbarCollapsed)

  if (collapsed) {
    return (
      <nav aria-label="Thanh công cụ" className="fixed top-1/2 left-0 z-30 -translate-y-1/2">
        <div className="rounded-r-xl border border-l-0 border-white/10 bg-black/55 py-1 pr-0.5">
          <ToolbarButton
            icon={<ExpandIcon />}
            label="Mở thanh công cụ"
            onClick={() => setCollapsed(false)}
          />
        </div>
      </nav>
    )
  }

  return (
    <nav
      aria-label="Thanh công cụ"
      className="fixed top-1/2 left-3 z-30 flex -translate-y-1/2 flex-col gap-1 rounded-2xl border border-white/10 bg-black/55 p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
    >
      {children}
      <div className="mx-2 my-1 h-px bg-white/10" />
      <ToolbarButton
        icon={<CollapseIcon />}
        label="Thu gọn thanh công cụ"
        onClick={() => setCollapsed(true)}
      />
    </nav>
  )
}
