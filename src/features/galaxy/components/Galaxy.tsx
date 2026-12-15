import { useMemo } from 'react'
import { LowResLayer } from '@/engine/rendering'
import { DEFAULT_GALAXY, generateStars, MIN_STAR_COUNT, type GalaxyConfig } from '../generation'
import { BackgroundStars } from './BackgroundStars'
import { DiffuseGlow } from './DiffuseGlow'
import { DustLanes } from './DustLanes'
import { GalaxyCore } from './GalaxyCore'
import { GalaxyStars } from './GalaxyStars'
import { Nebulae } from './Nebulae'

interface GalaxyProps {
  config?: GalaxyConfig
}

/** Gốc cảnh thiên hà: sinh dữ liệu một lần rồi ghép các lớp hiển thị. */
export function Galaxy({ config = DEFAULT_GALAXY }: GalaxyProps) {
  const stars = useMemo(() => generateStars(config), [config])
  return (
    <>
      <BackgroundStars />
      <group name="galaxy">
        <GalaxyCore bulgeRadius={config.bulgeRadius} flatten={config.bulgeFlatten} />
        <GalaxyStars field={stars} radius={config.radius} minCount={MIN_STAR_COUNT} />
        {/* Lớp mềm, tần số thấp: vẽ ở 1/2 độ phân giải (1/4 số pixel) rồi ghép. */}
        <LowResLayer scale={0.5}>
          <DiffuseGlow config={config} />
          <Nebulae config={config} />
          <DustLanes config={config} />
        </LowResLayer>
      </group>
    </>
  )
}
