import { useMemo } from 'react'
import { generateGlow, type GalaxyConfig } from '../generation'
import { SpriteLayer } from './SpriteLayer'

/** Lớp sáng khuếch tán của đĩa và nhánh (vẽ trước sao). */
export function DiffuseGlow({ config }: { config: GalaxyConfig }) {
  const field = useMemo(() => generateGlow(config), [config])
  return (
    <SpriteLayer
      field={field}
      additive
      opacity={1}
      maxPxFraction={0.12}
      flattenY={0.3}
      edgeOnAlpha={0.35}
      boundsRadius={config.radius * 1.3}
      renderOrder={0}
    />
  )
}
