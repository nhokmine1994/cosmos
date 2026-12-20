import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { registerPointerHandlers } from '@/engine/camera'
import { pickAt } from '@/engine/picking'
import { selectObject } from '@/features/objects'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { isSkyActive } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'
import { focusAny } from './navigation'

/** Hai lần click trái lên cùng đối tượng trong khoảng này (ms) = Focus. */
const DOUBLE_CLICK_MS = 350
/** Chạm đúp bằng ngón tay chậm hơn chuột. */
const DOUBLE_TAP_MS = 450
/** Bán kính chạm tối thiểu (px): đầu ngón tay ~ 9 mm. */
const TOUCH_PICK_RADIUS = 24

/**
 * Chọn bằng chuột/cảm ứng cho mọi nguồn marker (thiên hà, Hệ Mặt Trời): click/chạm chọn,
 * double-click/chạm đúp Focus, click phải/nhấn giữ mở menu, chạm 3 ngón ẩn/hiện giao diện,
 * rê chuột đổi con trỏ. Đặt trong canvas (cần vòng lặp frame).
 */
export function PointerSelection() {
  const canvas = useThree((s) => s.gl.domElement)
  const pointer = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    let last = { id: '', time: 0 }
    return registerPointerHandlers({
      onHover: (p) => {
        pointer.current = p
      },
      onMultiTap: (fingers) => {
        const ui = useUiStore.getState()
        if (fingers >= 3 && ui.phase === 'explore') ui.toggleUiHidden()
      },
      onClick: (x, y, button, touch) => {
        if (useUiStore.getState().phase !== 'explore' || isSkyActive()) return
        const id = pickAt(x, y, touch ? TOUCH_PICK_RADIUS : 0)
        const sel = useSelectionStore.getState()
        if (button === 2) {
          if (id) {
            selectObject(id)
            sel.openContextMenu({ objectId: id, x, y })
          } else sel.closeContextMenu()
          return
        }
        if (button !== 0) return
        if (sel.contextMenu) {
          sel.closeContextMenu()
          return
        }
        const now = performance.now()
        if (id && last.id === id && now - last.time < (touch ? DOUBLE_TAP_MS : DOUBLE_CLICK_MS)) {
          focusAny(id)
          last = { id: '', time: 0 }
          return
        }
        last = { id: id ?? '', time: now }
        selectObject(id)
      },
    })
  }, [])

  useFrame(() => {
    const ui = useUiStore.getState()
    const active = ui.phase === 'explore' && !ui.uiHidden && !isSkyActive()
    const p = active ? pointer.current : null
    const hovered = p ? pickAt(p.x, p.y) : null
    const sel = useSelectionStore.getState()
    if (hovered !== sel.hoveredId) {
      sel.setHovered(hovered)
      setCursor(canvas, hovered ? 'pointer' : '')
    }
  })

  return null
}

function setCursor(el: HTMLElement, cursor: string) {
  el.style.cursor = cursor
}
