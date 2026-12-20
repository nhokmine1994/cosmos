import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emitFlightFrame, onFlightFrame } from '@/engine/camera/flightBus'
import { MUSIC_GAIN } from '@/features/audio/config'
import { MusicPlayer } from '@/features/audio/music'
import { useMusicStore } from '@/stores/useMusicStore'

class FakeAudio {
  static last: FakeAudio
  src = ''
  loop = false
  paused = true
  currentTime = 0
  error: unknown = null
  fail: string | null = null
  constructor() {
    FakeAudio.last = this
  }
  canPlayType() {
    return FakeAudio.opusSupport
  }
  static opusSupport = 'probably'
  load() {
    this.error = null
  }
  play() {
    if (this.fail) return Promise.reject(Object.assign(new Error(), { name: this.fail }))
    this.paused = false
    return Promise.resolve()
  }
  pause() {
    this.paused = true
  }
}

function fakeContext() {
  const ramps: number[] = []
  const gain = {
    value: 0,
    cancelScheduledValues: () => {},
    setValueAtTime: (v: number) => (gain.value = v),
    linearRampToValueAtTime: (v: number) => {
      gain.value = v
      ramps.push(v)
    },
  }
  const node = { gain, connect: () => node }
  const ctx = {
    currentTime: 0,
    destination: node,
    createGain: () => node,
    createMediaElementSource: () => node,
  } as unknown as AudioContext
  return { ctx, gain }
}

describe('background music', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('Audio', FakeAudio)
    FakeAudio.opusSupport = 'probably'
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('loops, fades in to a very low level and always restarts from the beginning', async () => {
    const { ctx, gain } = fakeContext()
    const player = new MusicPlayer('/cosmos/dev/')
    player.start(ctx)
    await vi.advanceTimersByTimeAsync(0)
    const el = FakeAudio.last
    expect(el.src).toBe('/cosmos/dev/audio/ambient.ogg')
    expect(el.loop).toBe(true)
    expect(gain.value).toBe(MUSIC_GAIN)
    expect(MUSIC_GAIN).toBeLessThanOrEqual(0.15)

    el.currentTime = 90
    player.stop()
    expect(gain.value).toBe(0)
    await vi.advanceTimersByTimeAsync(1000)
    expect(el.paused).toBe(true)
    player.start(ctx)
    expect(el.currentTime).toBe(0)
  })

  it('off then quickly on again is not cut by the pending fade-out', async () => {
    const { ctx } = fakeContext()
    const player = new MusicPlayer('/')
    player.start(ctx)
    player.stop()
    player.start(ctx)
    await vi.advanceTimersByTimeAsync(2000)
    expect(FakeAudio.last.paused).toBe(false)
  })

  it('pauses with the tab and resumes where it was, unless turned off', async () => {
    const { ctx } = fakeContext()
    const player = new MusicPlayer('/')
    player.start(ctx)
    const el = FakeAudio.last
    el.currentTime = 42
    player.setHidden(true)
    expect(el.paused).toBe(true)
    player.setHidden(false)
    expect(el.paused).toBe(false)
    expect(el.currentTime).toBe(42)
    player.stop()
    await vi.advanceTimersByTimeAsync(1000)
    player.setHidden(false)
    expect(el.paused).toBe(true)
  })

  it('stays silent while the guide video is open, even across tab switches', async () => {
    const { ctx } = fakeContext()
    const player = new MusicPlayer('/')
    player.start(ctx)
    const el = FakeAudio.last
    el.currentTime = 42
    player.setHeld(true)
    expect(el.paused).toBe(true)
    player.setHidden(true)
    player.setHidden(false)
    expect(el.paused).toBe(true)
    player.setHeld(false)
    expect(el.paused).toBe(false)
    expect(el.currentTime).toBe(42)
  })

  it('falls back to MP3 and lets the next gesture retry when playback is blocked', async () => {
    const { ctx } = fakeContext()
    FakeAudio.opusSupport = ''
    const player = new MusicPlayer('/')
    player.start(ctx)
    expect(FakeAudio.last.src).toBe('/audio/ambient.mp3')
    await vi.advanceTimersByTimeAsync(0)
    FakeAudio.last.fail = 'NotAllowedError'
    player.start(ctx)
    await vi.advanceTimersByTimeAsync(0)
    expect(player.active).toBe(false)
  })

  it('is on by default', () => {
    expect(useMusicStore.getInitialState().enabled).toBe(true)
  })
})

describe('flight bus', () => {
  it('reports every flying frame, then the end exactly once', () => {
    const seen: boolean[] = []
    const off = onFlightFrame((f) => seen.push(f))
    for (const f of [false, true, true, false, false]) emitFlightFrame(f)
    off()
    emitFlightFrame(true)
    emitFlightFrame(false)
    expect(seen).toEqual([true, true, false])
  })
})
