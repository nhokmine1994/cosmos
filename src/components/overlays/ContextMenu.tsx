import { useEffect, useRef } from 'react'

export interface ContextMenuItem {
  id: string
  label: string
  shortcut?: string
  onSelect: () => void
}

interface ContextMenuProps {
  x: number
  y: number
  title: string
  items: readonly ContextMenuItem[]
  onClose: () => void
}

const WIDTH = 208

/** Menu chuột phải nhỏ, giữ trong khung nhìn. Đóng khi bấm ra ngoài (ESC: useUiShortcuts). */
export function ContextMenu({ x, y, title, items, onClose }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.querySelector('button')?.focus()
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose()
    }
    // Đăng ký ở frame sau để chính lần bấm mở menu không đóng nó.
    const id = requestAnimationFrame(() => window.addEventListener('pointerdown', onDown, true))
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('pointerdown', onDown, true)
    }
  }, [onClose])

  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const height = 36 + items.length * (coarse ? 44 : 34)
  const left = Math.max(8, Math.min(x, window.innerWidth - WIDTH - 8))
  const top = Math.max(8, Math.min(y, window.innerHeight - height - 8))

  return (
    <div
      ref={ref}
      role="menu"
      aria-label={title}
      style={{ left, top, width: WIDTH }}
      className="fixed z-40 overflow-hidden rounded-xl border border-white/10 bg-black/80 py-1 text-sm text-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
        e.preventDefault()
        const buttons = [...(ref.current?.querySelectorAll('button') ?? [])]
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
        const next = (i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
        buttons[next]?.focus()
      }}
    >
      <p className="truncate px-3 py-1.5 text-xs font-semibold tracking-wide text-white/50">
        {title}
      </p>
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          role="menuitem"
          onClick={it.onSelect}
          className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none pointer-coarse:py-3"
        >
          {it.label}
          {it.shortcut && <kbd className="text-xs text-white/40">{it.shortcut}</kbd>}
        </button>
      ))}
    </div>
  )
}
