interface CosmosLogoProps {
  className?: string
}

/** Biểu tượng COSMOS: lõi sáng, hai nhánh xoắn và một quỹ đạo nghiêng. SVG nội tuyến, không tải ngoài. */
export function CosmosLogo({ className }: CosmosLogoProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="cosmos-logo-core" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff7e6" />
          <stop offset="0.35" stopColor="#ffd9a0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffb860" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cosmos-logo-arm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9cc8ff" />
          <stop offset="1" stopColor="#c9a8ff" />
        </linearGradient>
      </defs>
      <ellipse
        cx="32"
        cy="32"
        rx="29"
        ry="11"
        transform="rotate(-24 32 32)"
        fill="none"
        stroke="white"
        strokeOpacity="0.28"
        strokeWidth="1"
      />
      <path
        d="M32 32 C 38 22, 52 22, 54 32 M32 32 C 26 42, 12 42, 10 32"
        fill="none"
        stroke="url(#cosmos-logo-arm)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M32 32 C 42 36, 44 50, 34 54 M32 32 C 22 28, 20 14, 30 10"
        fill="none"
        stroke="url(#cosmos-logo-arm)"
        strokeOpacity="0.55"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="12" fill="url(#cosmos-logo-core)" />
      <circle cx="32" cy="32" r="2.6" fill="#fffaf0" />
    </svg>
  )
}
