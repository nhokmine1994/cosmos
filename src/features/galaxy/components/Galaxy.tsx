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
  /** Hiệu ứng Star Glow: lớp sáng khuếch tán của đĩa và nhánh xoắn. */
  showStarGlow?: boolean
  /** Hiệu ứng Cosmic Dust: dải bụi tối dọc các nhánh xoắn. */
  showCosmicDust?: boolean
  /** Tỉ lệ độ phân giải của LowResLayer (chất lượng thích ứng giảm khi GPU quá tải). */
  lowResScale?: number
}

/**
 * Gốc cảnh thiên hà: sinh dữ liệu một lần rồi ghép các lớp hiển thị.
 * Ẩn lớp bằng `visible` (không tháo component) → tắt/bật tức thì, không sinh lại dữ liệu.
 */
export function Galaxy({
  config = DEFAULT_GALAXY,
  showStars = true,
  showNebulae = true,
  showStarGlow = true,
  showCosmicDust = true,
  lowResScale = 0.5,
}: GalaxyProps) {
  const stars = useMemo(() => generateStars(config), [config])
  const lowResActive = showStarGlow || showNebulae || showCosmicDust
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
        {/* Lớp mềm, tần số thấp: vẽ ở độ phân giải thấp rồi ghép; bỏ qua khi cả 3 tắt. */}
        <LowResLayer scale={lowResScale} active={lowResActive}>
          <group visible={showStarGlow}>
            <DiffuseGlow config={config} />
          </group>
          <group visible={showNebulae}>
            <Nebulae config={config} />
          </group>
          <group visible={showCosmicDust}>
            <DustLanes config={config} />
          </group>
        </LowResLayer>
      </group>
    </>
  )
}
