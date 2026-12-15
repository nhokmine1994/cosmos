import { create } from 'zustand'

/** Menu chuột phải đang mở trên một đối tượng, toạ độ CSS px trong cửa sổ. */
export interface ContextMenuState {
  objectId: string
  x: number
  y: number
}

interface SelectionState {
  /** Đối tượng đang chọn (id trong danh mục). */
  selectedId: string | null
  /** Đối tượng dưới con trỏ (đổi trạng thái chỉ khi khác đi). */
  hoveredId: string | null
  /** Inspector thu gọn thành thanh tiêu đề. */
  inspectorCollapsed: boolean
  contextMenu: ContextMenuState | null

  select: (id: string | null) => void
  setHovered: (id: string | null) => void
  setInspectorCollapsed: (collapsed: boolean) => void
  openContextMenu: (menu: ContextMenuState) => void
  closeContextMenu: () => void
}

/** Chọn / rê chuột / menu ngữ cảnh. Không lưu (P5 lưu riêng phần cần khôi phục). */
export const useSelectionStore = create<SelectionState>()((set) => ({
  selectedId: null,
  hoveredId: null,
  inspectorCollapsed: false,
  contextMenu: null,

  select: (selectedId) => set({ selectedId }),
  setHovered: (hoveredId) => set((s) => (s.hoveredId === hoveredId ? s : { hoveredId })),
  setInspectorCollapsed: (inspectorCollapsed) => set({ inspectorCollapsed }),
  openContextMenu: (contextMenu) => set({ contextMenu }),
  closeContextMenu: () => set({ contextMenu: null }),
}))
