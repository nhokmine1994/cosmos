import { formatNumber, t } from '@/i18n'

function coordinate(value: number, positive: string, negative: string, digits: number): string {
  const options = { minimumFractionDigits: digits, maximumFractionDigits: digits }
  return `${formatNumber(Math.abs(value), options)}° ${value >= 0 ? positive : negative}`
}

/** Vd. "21,028° B · 105,852° Đ". */
export function coordinatesText(lat: number, lonDeg: number, digits = 3): string {
  const lon = ((((lonDeg + 180) % 360) + 360) % 360) - 180
  return `${coordinate(lat, t('B', 'N'), t('N', 'S'), digits)} · ${coordinate(lon, t('Đ', 'E'), t('T', 'W'), digits)}`
}
