import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * Giai đoạn màn hình:
 * - splash: màn hình chào, camera tự trôi, người dùng chưa điều khiển;
 * - intro: camera bay vào (có thể bỏ qua);
 * - explore: Galaxy Explorer, người dùng điều khiển.
 */
export type ScreenPhase = 'splash' | 'intro' | 'explore'

/** Lựa chọn hiển thị lần gần nhất trên màn hình chào. */
export type DisplayPreference = 'fullscreen' | 'windowed'

/** Thông báo nhẹ, tự ẩn. `key` cho phép thay/xoá một thông báo theo chủ đề (vd. 'fullscreen'). */
export interface Toast {
  id: number
  key?: string
  message: string
}

let nextToastId = 1

/** Bảng nổi đang mở (mỗi lúc một bảng). */
export type PanelId =
  | 'settings'
  | 'layers'
  | 'effects'
  | 'search'
  | 'library'
  | 'create'
  | 'about'
  | 'sandbox'
  | 'exoplanets'

/** Hộp thoại xác nhận (thao tác quan trọng như xoá). */
export interface ConfirmRequest {
  title: string
  message: string
  confirmLabel: string
  /** 'danger' (mặc định): nút đỏ cho thao tác xoá; 'neutral': câu hỏi thường. */
  tone?: 'danger' | 'neutral'
  onConfirm: () => void
}

interface UiState {
  phase: ScreenPhase
  /** Ẩn toàn bộ giao diện (phím H): chỉ còn không gian 3D. */
  uiHidden: boolean
  /** Lựa chọn trên màn hình chào lần trước (lưu). Chỉ dùng để focus sẵn nút, không tự bật Fullscreen. */
  displayPreference: DisplayPreference | null
  toasts: Toast[]
  /** Toolbar thu gọn thành tab nhỏ (lưu). */
  toolbarCollapsed: boolean
  openPanel: PanelId | null
  /** Bảng kiến thức nhanh: mở được cùng lúc với bảng khác (vd. Creation Studio). Không lưu. */
  factsOpen: boolean
  /** Trình phát video hướng dẫn (hộp thoại phủ lên mọi lớp). Không lưu. */
  guideVideoOpen: boolean
  confirm: ConfirmRequest | null

  setPhase: (phase: ScreenPhase) => void
  setUiHidden: (hidden: boolean) => void
  toggleUiHidden: () => void
  setDisplayPreference: (preference: DisplayPreference) => void
  /** Hiện thông báo; cùng `key` thì thay thông báo cũ. */
  notify: (message: string, key?: string) => void
  dismissToast: (id: number) => void
  dismissToastKey: (key: string) => void
  setToolbarCollapsed: (collapsed: boolean) => void
  togglePanel: (panel: PanelId) => void
  closePanel: () => void
  setFactsOpen: (open: boolean) => void
  setGuideVideoOpen: (open: boolean) => void
  askConfirm: (request: ConfirmRequest) => void
  closeConfirm: () => void
}

/** Trạng thái giao diện (không phải mô phỏng). Chỉ các tuỳ chọn người dùng được lưu. */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      phase: 'splash',
      uiHidden: false,
      displayPreference: null,
      toasts: [],
      toolbarCollapsed: false,
      openPanel: null,
      factsOpen: false,
      guideVideoOpen: false,
      confirm: null,

      setPhase: (phase) => set({ phase }),
      setUiHidden: (uiHidden) => set({ uiHidden }),
      toggleUiHidden: () => set((s) => ({ uiHidden: !s.uiHidden })),
      setDisplayPreference: (displayPreference) => set({ displayPreference }),
      notify: (message, key) =>
        set((s) => ({
          toasts: [
            ...s.toasts.filter((t) => key === undefined || t.key !== key),
            { id: nextToastId++, key, message },
          ],
        })),
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      setToolbarCollapsed: (toolbarCollapsed) => set({ toolbarCollapsed }),
      // Mở bảng khác thì bảng kiến thức nhường chỗ (điện thoại chỉ đủ chỗ cho một bảng).
      togglePanel: (panel) =>
        set((s) => ({ openPanel: s.openPanel === panel ? null : panel, factsOpen: false })),
      closePanel: () => set({ openPanel: null }),
      setFactsOpen: (factsOpen) => set({ factsOpen }),
      setGuideVideoOpen: (guideVideoOpen) => set({ guideVideoOpen }),
      askConfirm: (confirm) => set({ confirm }),
      closeConfirm: () => set({ confirm: null }),
      dismissToastKey: (key) => set((s) => ({ toasts: s.toasts.filter((t) => t.key !== key) })),
    }),
    {
      name: 'cosmos-ui',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        displayPreference: s.displayPreference,
        toolbarCollapsed: s.toolbarCollapsed,
      }),
    },
  ),
)
