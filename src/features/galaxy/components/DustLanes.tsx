import { useMemo } from 'react'
import { generateDust, type GalaxyConfig } from '../generation'
import { SpriteLayer } from './SpriteLayer'

/** Dải bụi tối, bán trong suốt dọc các nhánh xoắn. Vẽ sau sao để che bớt ánh sáng. */
export function DustLanes({ config }: { config: GalaxyConfig }) {
  const field = useMemo(() => generateDust(config), [config])
  return (
    <SpriteLayer
      field={field}
      additive={false}
      opacity={0.85}
      maxPxFraction={0.14}
      coreRadius={config.bulgeRadius}
      flattenY={0.18}
      edgeOnAlpha={0.18}
      boundsRadius={config.radius * 1.2}
      renderOrder={2}
    />
  )
}
