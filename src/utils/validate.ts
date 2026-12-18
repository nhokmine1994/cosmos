import { t } from '@/i18n'
/**
 * Kiểm tra dữ liệu từ ngoài (file nhập, IndexedDB): mỗi hàm trả giá trị đúng kiểu hoặc ném
 * `ValidationError` có đường dẫn trường ("session.camera.position[1]: cần số…").
 */
export class ValidationError extends Error {}

export const fail = (path: string, what: string): never => {
  throw new ValidationError(`${path}: ${what}`)
}

export const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

export function obj(v: unknown, path: string): Record<string, unknown> {
  return isObj(v) ? v : fail(path, t('cần một object', 'expected an object'))
}

export function num(v: unknown, path: string, min = -Infinity, max = Infinity): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
    ? v
    : fail(path, `${t('cần số trong', 'expected a number in')} [${min}, ${max}]`)
}

export function bool(v: unknown, path: string): boolean {
  return typeof v === 'boolean' ? v : fail(path, t('cần true/false', 'expected true/false'))
}

const ID_MAX = 64

/** Mã: chỉ chữ, số và vài ký tự an toàn. */
export function id(v: unknown, path: string): string {
  return typeof v === 'string' && v.length > 0 && v.length <= ID_MAX && /^[\w.*+-]+$/.test(v)
    ? v
    : fail(path, t('mã không hợp lệ', 'invalid id'))
}

export function oneOf<T extends string>(v: unknown, options: readonly T[], path: string): T {
  return options.includes(v as T)
    ? (v as T)
    : fail(path, `${t('cần một trong', 'expected one of')} ${options.join(', ')}`)
}

export function vec3(v: unknown, path: string, max: number): [number, number, number] {
  if (!Array.isArray(v) || v.length !== 3) fail(path, t('cần [x, y, z]', 'expected [x, y, z]'))
  const a = v as unknown[]
  return [
    num(a[0], `${path}[0]`, -max, max),
    num(a[1], `${path}[1]`, -max, max),
    num(a[2], `${path}[2]`, -max, max),
  ]
}

export function list<T>(
  v: unknown,
  path: string,
  max: number,
  item: (x: unknown, p: string) => T,
): T[] {
  if (!Array.isArray(v)) fail(path, t('cần một mảng', 'expected an array'))
  return (v as unknown[]).slice(0, max).map((x, i) => item(x, `${path}[${i}]`))
}

/** Màu #rrggbb. */
export function hexColor(v: unknown, path: string): string {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)
    ? v.toLowerCase()
    : fail(path, t('cần màu dạng #rrggbb', 'expected a #rrggbb colour'))
}

/** Tên hiển thị: chuỗi, cắt khoảng trắng và độ dài; rỗng → `fallback`. */
export function text(v: unknown, max: number, fallback: string): string {
  const s = typeof v === 'string' ? v.trim().slice(0, max) : ''
  return s || fallback
}
