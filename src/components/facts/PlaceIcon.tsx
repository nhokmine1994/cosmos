import type { ReactNode } from 'react'
import { CreateIcon, ExoplanetsIcon, Icon } from '@/components/toolbar/icons'
import type { BodyPlace, Place } from '@/features/facts'

/** Quả cầu tô nhẹ màu đặc trưng, `children` là nét riêng của thiên thể. */
function Globe({ color, children }: { color: string; children?: ReactNode }) {
  return (
    <Icon>
      <circle cx="12" cy="12" r="8" fill={color} fillOpacity="0.45" />
      {children}
    </Icon>
  )
}

const BODY_ICON: Record<BodyPlace, ReactNode> = {
  sun: (
    <Icon>
      <circle cx="12" cy="12" r="4.5" fill="#ffc94d" fillOpacity="0.7" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5" />
    </Icon>
  ),
  mercury: (
    <Globe color="#b9aea3">
      <circle cx="9.5" cy="9.5" r="1.8" />
      <circle cx="14.5" cy="14" r="1.2" />
    </Globe>
  ),
  venus: (
    <Globe color="#f0cf8a">
      <path d="M5 9.5c4 1.6 8-1.8 13.6.2M4.6 14.5c4.4-1.8 8.4 1.8 14 0" />
    </Globe>
  ),
  earth: (
    <Globe color="#4d9bff">
      <path d="M8 5.2c.6 2 3.4 1.7 3.2 4-.2 1.8-2.8 1.5-3 3.4-.1 1.6 1.6 2 1.4 4M14.6 11.2c1.6-.6 3.2.2 5 .2M14.4 14.6c1-1 2.6-.2 3 .9" />
    </Globe>
  ),
  moon: (
    <Icon>
      <path
        d="M19.5 14.2A8 8 0 1 1 9.8 4.5a6.4 6.4 0 0 0 9.7 9.7z"
        fill="#e4e4ea"
        fillOpacity="0.4"
      />
    </Icon>
  ),
  mars: (
    <Globe color="#e0653a">
      <path d="M7.5 13c2.4-1.4 5.4 1.2 9-.4" />
      <circle cx="9" cy="8.8" r="1" />
    </Globe>
  ),
  jupiter: (
    <Globe color="#d9a272">
      <path d="M5.2 8h13.6M4.2 11.5h15.6M5 15.5h5.5" />
      <ellipse cx="14.6" cy="15.4" rx="2" ry="1.3" fill="#d4573a" />
    </Globe>
  ),
  saturn: (
    <Icon>
      <circle cx="12" cy="12" r="5.2" fill="#e6cf96" fillOpacity="0.5" />
      <ellipse cx="12" cy="12" rx="10" ry="3" transform="rotate(-20 12 12)" />
    </Icon>
  ),
  uranus: (
    <Icon>
      <circle cx="12" cy="12" r="6" fill="#9be3e6" fillOpacity="0.5" />
      <ellipse cx="12" cy="12" rx="2.4" ry="10" transform="rotate(8 12 12)" />
    </Icon>
  ),
  neptune: (
    <Globe color="#3f6bff">
      <path d="M6 9.6c2.6 1 4.6-1 7.2 0M10 14.6c2.6 1 5-1 8 0" />
    </Globe>
  ),
}

/** Biểu tượng của nơi đang xem. */
export function PlaceIcon({ place }: { place: Place }) {
  switch (place.kind) {
    case 'galaxy':
      return (
        <Icon>
          <circle cx="12" cy="12" r="1.8" fill="currentColor" />
          <path d="M13.8 12c.2 3.4-3.6 5-6.4 3.4C4 13.4 4.6 8 8.6 6M10.2 12c-.2-3.4 3.6-5 6.4-3.4 3.4 2 2.8 7.4-1.2 9.4" />
        </Icon>
      )
    case 'galactic-center':
      return (
        <Icon>
          <circle cx="12" cy="12" r="3.6" fill="#000" />
          <path d="M8.6 13.2C5 13.8 2.6 13.6 2.5 12.7c-.1-1 4.2-2.5 9.5-2.5s9.6 1.5 9.5 2.5c-.1.9-2.5 1.1-6.1.5" />
          <path d="M7 9.5a5.6 5.6 0 0 1 10 0M7.6 15.5a5.6 5.6 0 0 0 8.8 0" />
        </Icon>
      )
    case 'deep-sky':
      return (
        <Icon>
          <path d="M10 4.5 11.6 9l4.5 1.6-4.5 1.6L10 16.7l-1.6-4.5L3.9 10.6 8.4 9z" />
          <path d="m17.8 14.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
        </Icon>
      )
    case 'solar-system':
      return (
        <Icon>
          <circle cx="12" cy="12" r="2.6" fill="#ffc94d" fillOpacity="0.8" />
          <ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-20 12 12)" />
          <circle cx="19.6" cy="6.6" r="1.6" fill="currentColor" />
        </Icon>
      )
    case 'body':
      return BODY_ICON[place.body]
    case 'earth-ground':
      return (
        <Icon>
          <path d="m2.5 18.5 6-10 4 6.5 2.5-3.5 6.5 7z" fill="#6fbf73" fillOpacity="0.4" />
          <circle cx="17.5" cy="6" r="2" />
        </Icon>
      )
    case 'exoplanets':
      return <ExoplanetsIcon />
    case 'studio':
      return <CreateIcon />
  }
}
