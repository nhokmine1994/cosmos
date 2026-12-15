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
  /** Lớp Stars: sao của thiên hà và bầu trời sao nền. */
  showStars?: boolean
  /** Lớp Nebulae: các đám tinh vân sinh thủ tục. */
  showNebulae?: boolean
}

/**
 * Gốc cảnh thiên hà: sinh dữ liệu một lần rồi ghép các lớp hiển thị.
 * Ẩn lớp bằng `visible` (không tháo component) → tắt/bật tức thì, không sinh lại dữ liệu.
 */
export function Galaxy({
  config = DEFAULT_GALAXY,
  showStars = true,
  showNebulae = true,
}: GalaxyProps) {
  const stars = useMemo(() => generateStars(config), [config])
  return (
    <>
      <group visible={showStars}>
        <BackgroundStars />
      </group>
      <group name="galaxy">
        <GalaxyCore bulgeRadius={config.bulgeRadius} flatten={config.bulgeFlatten} />
        <group visible={showStars}>
          <GalaxyStars field={stars} radius={config.radius} minCount={MIN_STAR_COUNT} />
        </group>
        {/* Lớp mềm, tần số thấp: vẽ ở 1/2 độ phân giải (1/4 số pixel) rồi ghép. */}
        <LowResLayer scale={0.5}>
          <DiffuseGlow config={config} />
          <group visible={showNebulae}>
            <Nebulae config={config} />
          </group>
          <DustLanes config={config} />
        </LowResLayer>
      </group>
    </>
  )
}
