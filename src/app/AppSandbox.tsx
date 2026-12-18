import { useCallback, useEffect, useRef, useState } from 'react'
import { SandboxCanvas, type AddRequest } from '@/components/sandbox/SandboxCanvas'
import { SandboxView } from '@/components/sandbox/SandboxView'
import {
  circularSpeed,
  getPreset,
  MAX_BODIES,
  SANDBOX_PRESETS,
  type Body,
  type SandboxCommand,
  type SandboxFrame,
} from '@/features/sandbox'
import { t } from '@/i18n'
import { useUiStore } from '@/stores/useUiStore'

const SPEEDS = [0.25, 1, 4]
/** Vận tốc thả = vector kéo × hệ số này (đơn vị mô phỏng / đơn vị thời gian). */
const DRAG_VELOCITY = 0.15

function massOptions() {
  return [
    { id: 'planet', label: t('Hành tinh', 'Planet'), m: 1 },
    { id: 'star', label: t('Sao', 'Star'), m: 300 },
  ]
}

/** Vật nặng nhất (để chạm = quỹ đạo tròn quanh nó). */
function heaviest(f: SandboxFrame | null): { x: number; y: number; m: number } | null {
  if (!f || f.n === 0) return null
  let k = 0
  for (let i = 1; i < f.n; i++) if (f.m[i] > f.m[k]) k = i
  return { x: f.x[k], y: f.y[k], m: f.m[k] }
}

/** Hộp cát n-body: Worker tính, canvas 2D vẽ. Cảnh 3D tạm dừng vẽ khi bảng này mở (App). */
export function AppSandbox() {
  const close = useUiStore((s) => s.closePanel)
  const notify = useUiStore((s) => s.notify)
  const workerRef = useRef<Worker | null>(null)
  const frameRef = useRef<SandboxFrame | null>(null)
  const [presetId, setPresetId] = useState(SANDBOX_PRESETS[0].id)
  const [running, setRunning] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [massId, setMassId] = useState('planet')
  const [trails, setTrails] = useState(true)
  const [view, setView] = useState(SANDBOX_PRESETS[0].view)
  const [stats, setStats] = useState({ n: 0, t: 0, drift: 0 })

  const send = useCallback((cmd: SandboxCommand) => workerRef.current?.postMessage(cmd), [])

  /** Gửi kịch bản cho Worker (không đổi state React). */
  const sendPreset = useCallback(
    (id: string) => {
      const p = getPreset(id)
      send({
        type: 'load',
        bodies: p.bodies(),
        dt: p.dt,
        softening: p.softening,
        timeScale: p.timeScale,
      })
    },
    [send],
  )
  const presetRef = useRef(presetId)
  const choosePreset = (id: string) => {
    presetRef.current = id
    setPresetId(id)
    setView(getPreset(id).view)
    sendPreset(id)
  }

  // Vòng đời Worker gắn với bảng.
  useEffect(() => {
    const worker = new Worker(new URL('../features/sandbox/sandbox.worker.ts', import.meta.url), {
      type: 'module',
    })
    workerRef.current = worker
    sendPreset(presetRef.current)
    let lastStats = 0
    worker.onmessage = (e: MessageEvent<SandboxFrame>) => {
      frameRef.current = e.data
      const now = performance.now()
      if (now - lastStats > 250) {
        lastStats = now
        setStats({ n: e.data.n, t: e.data.t, drift: e.data.drift })
      }
    }
    worker.onerror = () =>
      notify(
        t(
          'Không chạy được mô phỏng (Web Worker lỗi).',
          'The simulation failed (Web Worker error).',
        ),
        'sandbox',
      )
    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [notify, sendPreset])

  useEffect(() => send({ type: 'run', running }), [running, send])
  useEffect(() => send({ type: 'speed', value: speed }), [speed, send])

  const getFrame = useCallback(() => frameRef.current, [])
  const masses = massOptions()

  const onAdd = (req: AddRequest) => {
    if ((frameRef.current?.n ?? 0) >= MAX_BODIES) {
      notify(t(`Tối đa ${MAX_BODIES} vật thể.`, `At most ${MAX_BODIES} bodies.`), 'sandbox-max')
      return
    }
    const m = masses.find((o) => o.id === massId)?.m ?? 1
    let vx = req.dx * DRAG_VELOCITY
    let vy = req.dy * DRAG_VELOCITY
    const center = heaviest(frameRef.current)
    if (req.tap && center) {
      const rx = req.x - center.x
      const ry = req.y - center.y
      const r = Math.hypot(rx, ry)
      if (r > 1e-6) {
        const v = circularSpeed(center.m, r)
        vx = (-ry / r) * v
        vy = (rx / r) * v
      }
    }
    const body: Body = { x: req.x, y: req.y, vx, vy, m }
    send({ type: 'add', body })
  }

  const preset = getPreset(presetId)
  return (
    <SandboxView
      presets={SANDBOX_PRESETS.map((p) => ({ id: p.id, label: p.label() }))}
      presetId={presetId}
      presetDescription={preset.description()}
      onPreset={choosePreset}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onReset={() => choosePreset(presetId)}
      speeds={SPEEDS}
      speed={speed}
      onSpeed={setSpeed}
      masses={masses}
      massId={massId}
      onMass={setMassId}
      trails={trails}
      onTrails={setTrails}
      count={stats.n}
      maxCount={MAX_BODIES}
      time={stats.t}
      drift={stats.drift}
      onClose={close}
    >
      <SandboxCanvas
        getFrame={getFrame}
        view={view}
        onViewChange={setView}
        trails={trails}
        onAdd={onAdd}
      />
    </SandboxView>
  )
}
