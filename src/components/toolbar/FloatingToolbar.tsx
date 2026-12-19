import type { ReactNode } from 'react'
import { useUiStore } from '@/stores/useUiStore'
import { CollapseIcon, ExpandIcon } from './icons'
import { ToolbarButton } from './ToolbarButton'
import { t } from '@/i18n'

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
      <nav
        aria-label={t('Thanh công cụ', 'Toolbar')}
        className="phone-p:top-auto phone-p:bottom-[max(0.75rem,env(safe-area-inset-bottom))] phone-p:translate-y-0 fixed top-1/2 left-0 z-30 -translate-y-1/2"
      >
        <div className="rounded-r-xl border border-l-0 border-white/10 bg-black/55 py-1 pr-0.5">
          <ToolbarButton
            icon={<ExpandIcon />}
            label={t('Mở thanh công cụ', 'Open toolbar')}
            onClick={() => setCollapsed(false)}
          />
        </div>
      </nav>
    )
  }

  return (
    <nav
      aria-label={t('Thanh công cụ', 'Toolbar')}
      className="no-scrollbar short-fine:top-3 short-fine:translate-y-0 short-fine:gap-0.5 short-coarse:top-2 short-coarse:max-h-[calc(100dvh-1rem)] short-coarse:translate-y-0 short-coarse:gap-0.5 short-coarse:overflow-y-auto phone-p:top-auto phone-p:right-0 phone-p:bottom-0 phone-p:left-0 phone-p:translate-y-0 phone-p:flex-row phone-p:overflow-x-auto phone-p:rounded-none phone-p:rounded-t-2xl phone-p:border-x-0 phone-p:border-b-0 phone-p:bg-black/70 phone-p:px-2 phone-p:pb-[max(0.375rem,env(safe-area-inset-bottom))] phone-l:top-2 phone-l:bottom-2 phone-l:left-[max(0.5rem,env(safe-area-inset-left))] phone-l:translate-y-0 phone-l:overflow-y-auto fixed top-1/2 left-3 z-30 flex -translate-y-1/2 flex-col gap-1 rounded-2xl border border-white/10 bg-black/55 p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
    >
      {children}
      <div className="phone-p:mx-1 phone-p:my-2 phone-p:h-auto phone-p:w-px mx-2 my-1 h-px shrink-0 bg-white/10" />
      <ToolbarButton
        icon={<CollapseIcon />}
        label={t('Thu gọn thanh công cụ', 'Collapse toolbar')}
        onClick={() => setCollapsed(true)}
      />
    </nav>
  )
}
