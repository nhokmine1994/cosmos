import { useMemo } from 'react'
import { generateNebulae, type GalaxyConfig } from '../generation'
import { SpriteLayer } from './SpriteLayer'

/** Các tinh vân phát xạ / phản xạ, cộng sáng, vẽ sau sao và trước bụi. */
export function Nebulae({ config }: { config: GalaxyConfig }) {
  const { sprites } = useMemo(() => generateNebulae(config), [config])
  return (
    <SpriteLayer
      field={sprites}
      additive
      opacity={0.6}
      maxPxFraction={0.3}
      minPx={1}
      flattenY={0.7}
      boundsRadius={config.radius * 1.2}
      renderOrder={1}
    />
  )
}
