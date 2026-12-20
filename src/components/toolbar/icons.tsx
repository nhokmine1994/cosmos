import type { ReactNode } from 'react'

/** Bộ icon nét mảnh 24×24 nội tuyến (không tải font/icon ngoài). */
export function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const ExploreIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5z" />
  </Icon>
)

export const SettingsIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2 1.2M17.8 15.3l2 1.2M4.2 16.5l2-1.2M17.8 8.7l2-1.2" />
    <circle cx="12" cy="12" r="6.5" />
  </Icon>
)

export const EnterFullscreenIcon = () => (
  <Icon>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </Icon>
)

export const ExitFullscreenIcon = () => (
  <Icon>
    <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
  </Icon>
)

export const HideUiIcon = () => (
  <Icon>
    <path d="M3 12s3.5-6 9-6c1.6 0 3 .5 4.2 1.2M21 12s-3.5 6-9 6c-1.6 0-3-.5-4.2-1.2" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M4 20 20 4" />
  </Icon>
)

export const CollapseIcon = () => (
  <Icon>
    <path d="m14 7-5 5 5 5" />
  </Icon>
)

export const ExpandIcon = () => (
  <Icon>
    <path d="m10 7 5 5-5 5" />
  </Icon>
)

export const SearchIcon = () => (
  <Icon>
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="m15 15 5 5" />
  </Icon>
)

export const LayersIcon = () => (
  <Icon>
    <path d="m12 3 9 5-9 5-9-5z" />
    <path d="m3 13 9 5 9-5" />
  </Icon>
)

export const FocusIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="2.5" />
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </Icon>
)

export const BookmarkIcon = ({ filled = false }: { filled?: boolean }) => (
  <Icon>
    <path d="M6 3.5h12v17l-6-4.2-6 4.2z" fill={filled ? 'currentColor' : 'none'} />
  </Icon>
)

export const PlayIcon = () => (
  <Icon>
    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
  </Icon>
)

export const PauseIcon = () => (
  <Icon>
    <path d="M8 5.5v13M16 5.5v13" strokeWidth="2.6" />
  </Icon>
)

export const SlowerIcon = () => (
  <Icon>
    <path d="m11.5 7-5 5 5 5M18 7l-5 5 5 5" />
  </Icon>
)

export const FasterIcon = () => (
  <Icon>
    <path d="m12.5 7 5 5-5 5M6 7l5 5-5 5" />
  </Icon>
)

export const ResetTimeIcon = () => (
  <Icon>
    <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
    <path d="M4.5 4.5v3.5H8" />
    <path d="M12 8.5V12l2.5 1.5" />
  </Icon>
)

export const SavedIcon = () => (
  <Icon>
    <path d="M8 7V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v12l-2.5-1.8" />
    <path d="M5 8h8.5a1 1 0 0 1 1 1v11.5L9.75 17 5 20.5z" />
  </Icon>
)

/** Creation Studio: hành tinh có vành + dấu cộng. */
export const CreateIcon = () => (
  <Icon>
    <circle cx="10" cy="13" r="5" />
    <path d="M3.5 15.5c2.5 1.6 9.5-.6 13-4" />
    <path d="M18 3v6M15 6h6" />
  </Icon>
)

/** Hiệu ứng hình ảnh: tia sáng lấp lánh. */
export const EffectsIcon = () => (
  <Icon>
    <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
    <path d="M19 16v3M17.5 17.5h3M5 17v2M4 18h2" />
  </Icon>
)

/** Cinematic Mode: khung phim / máy quay. */
export const CinematicIcon = () => (
  <Icon>
    <rect x="3.5" y="6.5" width="12.5" height="11" rx="2" />
    <path d="m16 10 4.5-2.5v9L16 14" />
  </Icon>
)

/** Hệ hành tinh xa: sao ở giữa, hai quỹ đạo có hành tinh. */
export const ExoplanetsIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="1.8" />
    <ellipse cx="12" cy="12" rx="5.5" ry="4.2" />
    <ellipse cx="12" cy="12" rx="9.5" ry="7.5" />
    <circle cx="17.2" cy="10.6" r="1" fill="currentColor" />
    <circle cx="4.4" cy="16.4" r="1.4" fill="currentColor" />
  </Icon>
)

/** Video hướng dẫn: màn hình có nút phát. */
export const GuideVideoIcon = () => (
  <Icon>
    <rect x="3" y="4.5" width="18" height="13" rx="2" />
    <path d="M10.2 8.3v5.4l4.4-2.7zM8.5 20.5h7" />
  </Icon>
)

/** Giới thiệu / nguồn dữ liệu. */
export const InfoIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Icon>
)

/** Vị trí của tôi: ống ngắm. */
export const LocateIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="6.5" />
    <circle cx="12" cy="12" r="1.8" />
    <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
  </Icon>
)

/** Ngắm trời từ mặt đất: đường chân trời, trăng và sao. */
export const SkyIcon = () => (
  <Icon>
    <path d="M2.5 19.5h19M5 19.5a7 4.5 0 0 1 14 0" />
    <path d="M14.5 4.2a4 4 0 1 0 3.3 6 3.4 3.4 0 0 1-3.3-6z" />
    <path d="M6.5 5.2v3M5 6.7h3M9 11.5h.01" />
  </Icon>
)

export const SandboxIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="2.2" />
    <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-25 12 12)" />
    <circle cx="19.5" cy="8.6" r="1.2" />
  </Icon>
)
