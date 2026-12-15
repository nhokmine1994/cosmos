/**
 * Hệ số làm mượt theo hàm mũ, độc lập với FPS: sau 1/λ giây còn lại e⁻¹ ≈ 37% khoảng cách.
 * Dùng `x += (target - x) * dampFactor(λ, dt)`.
 */
export function dampFactor(lambda: number, dt: number): number {
  return 1 - Math.exp(-lambda * dt)
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * dampFactor(lambda, dt)
}
