import { useEffect, useRef } from 'react'
import { registerPhotoSource } from '@/engine/capture'
import type { SandboxFrame } from '@/features/sandbox'

export interface AddRequest {
  x: number
  y: number
  /** Vector kéo (đơn vị mô phỏng); 0 khi chỉ chạm. */
  dx: number
  dy: number
  tap: boolean
}

interface SandboxCanvasProps {
  getFrame: () => SandboxFrame | null
  /** Bán kính vùng nhìn (đơn vị mô phỏng) theo cạnh ngắn của màn hình. */
  view: number
  onViewChange: (view: number) => void
  trails: boolean
  onAdd: (req: AddRequest) => void
}

const TAP_PX = 8

function bodyStyle(m: number): { color: string; r: number } {
  const r = Math.min(9, Math.max(1.4, 1.1 + Math.cbrt(m) * 0.75))
  if (m >= 100) return { color: '#fff4d6', r }
  if (m >= 2) return { color: '#ffb36b', r }
  if (m >= 0.2) return { color: '#9fd0ff', r }
  return { color: '#c9d6ff', r }
}

/**
 * Canvas 2D nhìn từ trên: vẽ ảnh chụp mới nhất từ Worker mỗi khung hình. Kéo để thả vật thể có vận
 * tốc (mũi tên = hướng và độ lớn), chạm để thả vật thể quỹ đạo tròn; lăn chuột / chụm 2 ngón để zoom.
 */
export function SandboxCanvas({ getFrame, view, onViewChange, trails, onAdd }: SandboxCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const viewRef = useRef(view)
  const trailsRef = useRef(trails)
  const dragRef = useRef<{ id: number; sx: number; sy: number; x: number; y: number } | null>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<{ dist: number; view: number } | null>(null)
  const clearRef = useRef(true)
  const prevRef = useRef<SandboxFrame | null>(null)

  useEffect(() => {
    viewRef.current = view
    clearRef.current = true
  }, [view])
  useEffect(() => {
    trailsRef.current = trails
    clearRef.current = true
  }, [trails])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    const draw = () => {
      raf = requestAnimationFrame(draw)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.round(canvas.clientWidth * dpr)
      const h = Math.round(canvas.clientHeight * dpr)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        clearRef.current = true
      }
      const scale = Math.min(w, h) / 2 / viewRef.current
      if (trailsRef.current && !clearRef.current) {
        ctx.fillStyle = 'rgba(0,0,0,0.06)'
        ctx.fillRect(0, 0, w, h)
      } else {
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, w, h)
        clearRef.current = false
      }
      const f = getFrame()
      const prev = prevRef.current
      if (f && trailsRef.current && prev && prev !== f && prev.n === f.n && f.t >= prev.t) {
        // Vệt liền nét: nối vị trí cũ → mới (không phụ thuộc tốc độ khung hình).
        ctx.lineWidth = dpr
        ctx.strokeStyle = 'rgba(150,180,255,0.35)'
        ctx.beginPath()
        for (let i = 0; i < f.n; i++) {
          ctx.moveTo(w / 2 + prev.x[i] * scale, h / 2 - prev.y[i] * scale)
          ctx.lineTo(w / 2 + f.x[i] * scale, h / 2 - f.y[i] * scale)
        }
        ctx.stroke()
      }
      prevRef.current = f
      if (f) {
        for (let i = 0; i < f.n; i++) {
          const { color, r } = bodyStyle(f.m[i])
          const px = w / 2 + f.x[i] * scale
          const py = h / 2 - f.y[i] * scale
          if (px < -20 || py < -20 || px > w + 20 || py > h + 20) continue
          ctx.fillStyle = color
          ctx.beginPath()
          ctx.arc(px, py, r * dpr, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      const d = dragRef.current
      if (d) {
        ctx.strokeStyle = 'rgba(125,211,252,0.9)'
        ctx.lineWidth = 1.5 * dpr
        ctx.beginPath()
        ctx.moveTo(d.sx * dpr, d.sy * dpr)
        ctx.lineTo(d.x * dpr, d.y * dpr)
        ctx.stroke()
        ctx.fillStyle = '#7dd3fc'
        ctx.beginPath()
        ctx.arc(d.sx * dpr, d.sy * dpr, 3 * dpr, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [getFrame])

  // Canvas 2D giữ nguyên hình giữa các frame: chụp thẳng những gì đang thấy, gồm cả vệt.
  useEffect(() => registerPhotoSource((copy) => copy(canvasRef.current!)), [])

  const toWorld = (sx: number, sy: number) => {
    const c = canvasRef.current!
    const scale = Math.min(c.clientWidth, c.clientHeight) / 2 / viewRef.current
    return { x: (sx - c.clientWidth / 2) / scale, y: -(sy - c.clientHeight / 2) / scale, scale }
  }

  const local = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const pinchDistance = () => {
    const [a, b] = [...pointers.current.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
      onPointerDown={(e) => {
        if (e.button !== 0) return
        const p = local(e)
        pointers.current.set(e.pointerId, p)
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // Con trỏ ảo (test) không capture được.
        }
        if (pointers.current.size === 2) {
          dragRef.current = null
          pinchRef.current = { dist: pinchDistance(), view: viewRef.current }
        } else if (pointers.current.size === 1) {
          dragRef.current = { id: e.pointerId, sx: p.x, sy: p.y, x: p.x, y: p.y }
        }
      }}
      onPointerMove={(e) => {
        if (!pointers.current.has(e.pointerId)) return
        const p = local(e)
        pointers.current.set(e.pointerId, p)
        const pinch = pinchRef.current
        if (pinch && pointers.current.size === 2) {
          const dist = pinchDistance()
          if (dist > 0) onViewChange(clampView((pinch.view * pinch.dist) / dist))
          return
        }
        const d = dragRef.current
        if (d && d.id === e.pointerId) {
          d.x = p.x
          d.y = p.y
        }
      }}
      onPointerUp={(e) => {
        pointers.current.delete(e.pointerId)
        if (pointers.current.size < 2) pinchRef.current = null
        const d = dragRef.current
        if (!d || d.id !== e.pointerId) return
        dragRef.current = null
        const start = toWorld(d.sx, d.sy)
        const moved = Math.hypot(d.x - d.sx, d.y - d.sy)
        const tap = moved < TAP_PX
        onAdd({
          x: start.x,
          y: start.y,
          dx: tap ? 0 : (d.x - d.sx) / start.scale,
          dy: tap ? 0 : -(d.y - d.sy) / start.scale,
          tap,
        })
      }}
      onPointerCancel={(e) => {
        pointers.current.delete(e.pointerId)
        pinchRef.current = null
        dragRef.current = null
      }}
      onWheel={(e) => onViewChange(clampView(viewRef.current * Math.exp(e.deltaY * 0.001)))}
    />
  )
}

function clampView(v: number): number {
  return Math.min(2000, Math.max(5, v))
}
