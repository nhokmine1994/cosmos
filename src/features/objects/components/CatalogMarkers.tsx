import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { registerPointerHandlers } from '@/engine/camera'
import { useAppStore } from '@/stores/useAppStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CatalogObject } from '@/types/celestial'
import { MarkerField } from '../MarkerField'
import { focusObject, selectObject } from '../objectActions'

/** Hai lần click trái lên cùng đối tượng trong khoảng này (ms) = Focus. */
const DOUBLE_CLICK_MS = 350

interface CatalogMarkersProps {
  objects: readonly CatalogObject[]
}

/**
 * Marker cho thiên thể trong danh mục (một draw call), vòng chọn / rê chuột và nhãn.
 * Click trái chọn, double-click Focus, click phải mở menu. Đặt trong OverlayLayer.
 */
export function CatalogMarkers({ objects }: CatalogMarkersProps) {
  const canvas = useThree((s) => s.gl.domElement)
  const field = useMemo(() => new MarkerField(objects), [objects])
  const pointer = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    let last = { id: '', time: 0 }
    return registerPointerHandlers({
      onHover: (p) => {
        pointer.current = p
      },
      onClick: (x, y, button) => {
        if (useUiStore.getState().phase !== 'explore') return
        const id = field.pick(x, y)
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
        if (id && last.id === id && now - last.time < DOUBLE_CLICK_MS) {
          focusObject(id)
          last = { id: '', time: 0 }
          return
        }
        last = { id: id ?? '', time: now }
        selectObject(id)
      },
    })
  }, [field])

  useFrame((state, delta) => {
    const ui = useUiStore.getState()
    const sel = useSelectionStore.getState()
    const hovered = field.update(state, delta, {
      active: ui.phase === 'explore' && !ui.uiHidden,
      layers: useAppStore.getState().settings.layers,
      selectedId: sel.selectedId,
      hoveredId: sel.hoveredId,
      pointer: pointer.current,
    })
    if (hovered !== sel.hoveredId) {
      sel.setHovered(hovered)
      setCursor(canvas, hovered ? 'pointer' : '')
    }
  })

  useEffect(() => () => field.dispose(), [field])

  return <points geometry={field.geometry} material={field.material} frustumCulled={false} />
}

function setCursor(el: HTMLElement, cursor: string) {
  el.style.cursor = cursor
}
