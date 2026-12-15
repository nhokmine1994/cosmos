import type { ReactNode } from 'react'

/** Bộ icon nét mảnh 24×24 nội tuyến (không tải font/icon ngoài). */
function Icon({ children }: { children: ReactNode }) {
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
