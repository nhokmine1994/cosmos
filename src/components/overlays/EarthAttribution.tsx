import { IMAGERY, LINKS } from '@/features/earth-surface'
import { t } from '@/i18n'

const A = 'pointer-events-auto underline decoration-white/30 underline-offset-2 hover:text-white'

/**
 * Ghi nguồn ảnh vệ tinh và địa hình, hiện mọi lúc ảnh đang hiển thị (điều khoản EOX), kể cả khi ẩn
 * giao diện. Câu chữ của EOX giữ nguyên tiếng Anh.
 */
export function EarthAttribution({ className = '' }: { className?: string }) {
  const link = (href: string, text: string) => (
    <a href={href} target="_blank" rel="noreferrer" className={A}>
      {text}
    </a>
  )
  return (
    <p
      data-testid="earth-attribution"
      className={`pointer-events-none w-fit rounded bg-black/55 px-1.5 text-[10px] leading-tight text-white/75 ${className}`}
    >
      {link(LINKS.eoxCloudless, 'EOxCloudless')} {IMAGERY.year} by{' '}
      {link(LINKS.eox, 'EOX IT Services GmbH')} (Contains modified Copernicus Sentinel data{' '}
      {IMAGERY.dataYears}), {link(IMAGERY.licenseUrl, IMAGERY.license)},{' '}
      {link(LINKS.eoxMaps, 'EOX::Maps')} · {t('Địa hình:', 'Terrain:')}{' '}
      {link(LINKS.terrainTiles, 'Mapzen Terrain Tiles')} (
      {link(LINKS.terrainAttribution, t('nguồn', 'sources'))})
    </p>
  )
}
