import { useMemo } from 'react'
import { DEFAULT_GALAXY, generateStars, type GalaxyConfig } from '../generation'
import { DiffuseGlow } from './DiffuseGlow'
import { DustLanes } from './DustLanes'
import { GalaxyCore } from './GalaxyCore'
import { GalaxyStars } from './GalaxyStars'

interface GalaxyProps {
  config?: GalaxyConfig
}

/** Gốc cảnh thiên hà: sinh dữ liệu một lần rồi ghép các lớp hiển thị. */
export function Galaxy({ config = DEFAULT_GALAXY }: GalaxyProps) {
  const stars = useMemo(() => generateStars(config), [config])
  return (
    <group name="galaxy">
      <GalaxyCore bulgeRadius={config.bulgeRadius} flatten={config.bulgeFlatten} />
      <DiffuseGlow config={config} />
      <GalaxyStars field={stars} radius={config.radius} />
      <DustLanes config={config} />
    </group>
  )
}
