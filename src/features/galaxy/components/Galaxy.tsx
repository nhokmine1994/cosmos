import { useMemo } from 'react'
import { DEFAULT_GALAXY, generateStars, type GalaxyConfig } from '../generation'
import { GalaxyStars } from './GalaxyStars'

interface GalaxyProps {
  config?: GalaxyConfig
}

/** Gốc cảnh thiên hà: sinh dữ liệu một lần rồi ghép các lớp hiển thị. */
export function Galaxy({ config = DEFAULT_GALAXY }: GalaxyProps) {
  const stars = useMemo(() => generateStars(config), [config])
  return (
    <group name="galaxy">
      <GalaxyStars field={stars} radius={config.radius} />
    </group>
  )
}
