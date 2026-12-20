import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  endOnboarding,
  goToOnboardingStep,
  replayOnboarding,
  startOnboardingIfNew,
} from '@/app/onboarding'
import { registerCameraRig, type CameraRigApi, type CameraView } from '@/engine/camera/rigApi'
import { ONBOARDING_KEY, ONBOARDING_STEPS } from '@/features/onboarding'
import { codeFor, keyLabel } from '@/features/keybindings'
import { setLang } from '@/i18n'
import { useAppStore } from '@/stores/useAppStore'
import { useOnboardingStore } from '@/stores/useOnboardingStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'

const key = (id: string) => keyLabel(codeFor({}, id))

describe('onboarding steps', () => {
  afterEach(() => setLang('vi'))

  it('goes from the galaxy into the Solar System and never back', () => {
    const kinds = ONBOARDING_STEPS.map((s) => s.destination.kind)
    expect(kinds).toEqual(['galaxy', 'galaxy', 'galaxy', 'system', 'system', 'system'])
    expect(new Set(ONBOARDING_STEPS.map((s) => s.id)).size).toBe(ONBOARDING_STEPS.length)
  })

  it('has different, non-empty Vietnamese and English text for every step', () => {
    const texts = (lang: 'vi' | 'en') => {
      setLang(lang)
      return ONBOARDING_STEPS.map((s) => ({
        title: s.title(),
        body: s.body(),
        actions: [...s.mouse(key), ...s.touch()].map((h) => h.action),
        inputs: [...s.mouse(key), ...s.touch()].map((h) => h.input),
      }))
    }
    const vi = texts('vi')
    const en = texts('en')
    vi.forEach((v, i) => {
      expect(v.title).not.toBe(en[i].title)
      expect(v.body).not.toBe(en[i].body)
      v.actions.forEach((a, j) => expect(a).not.toBe(en[i].actions[j]))
      for (const s of [...v.inputs, ...en[i].inputs]) expect(s.length).toBeGreaterThan(0)
    })
  })

  it('shows the keys the user has assigned', () => {
    const custom = (id: string) => keyLabel(codeFor({ forward: 'KeyI' }, id))
    expect(ONBOARDING_STEPS[1].mouse(custom).map((h) => h.input)).toContain('I / S')
  })
})

describe('? button line', () => {
  afterEach(() => setLang('vi'))

  it('is on the Solar System stop only', () => {
    expect(ONBOARDING_STEPS.filter((s) => s.factsButton).map((s) => s.id)).toEqual(['solar-system'])
  })

  it('names the corner and the gesture in both languages', () => {
    const line = ONBOARDING_STEPS.find((s) => s.factsButton)!.factsButton!
    expect(line({ corner: 'bottom', coarse: false })).toMatch(
      /góc phải dưới: bấm .*kiến thức nhanh/,
    )
    expect(line({ corner: 'top', coarse: true })).toMatch(/góc phải trên: chạm/)
    setLang('en')
    expect(line({ corner: 'bottom', coarse: false })).toMatch(/bottom right: click .*quick facts/)
    expect(line({ corner: 'top', coarse: true })).toMatch(/top right: tap/)
  })
})

describe('onboarding flow', () => {
  const storage = new Map<string, string>()
  const here: CameraView = {
    scale: 'system',
    anchor: 'mars',
    position: [0, 0, 1],
    target: [0, 0, 0],
  }
  const rig = {
    getView: vi.fn(() => here),
    setView: vi.fn(),
    focusSystemBody: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    storage.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => void storage.set(k, v),
    })
    registerCameraRig(rig as unknown as CameraRigApi)
    useOnboardingStore.getState().set({ active: false, step: 0 })
  })
  afterEach(() => {
    registerCameraRig(null)
    vi.unstubAllGlobals()
  })

  // Chạy trước các ca khác: cờ "đã xem" còn được nhớ trong bộ nhớ của lần mở này.
  it('starts once per device, marks it seen only when finished or skipped', () => {
    startOnboardingIfNew()
    expect(useOnboardingStore.getState()).toMatchObject({ active: true, step: 0 })
    expect(storage.has(ONBOARDING_KEY)).toBe(false)
    endOnboarding()
    expect(storage.get(ONBOARDING_KEY)).toBe('1')
    // Lần đầu: ở lại chỗ đang xem.
    expect(rig.setView).toHaveBeenCalledTimes(1)
    startOnboardingIfNew()
    expect(useOnboardingStore.getState().active).toBe(false)
  })

  it('moves the camera to each stop in orbit mode with nothing selected', () => {
    replayOnboarding()
    useAppStore.getState().setCameraMode('free')
    useSelectionStore.getState().select('sun')
    goToOnboardingStep(4)
    expect(rig.focusSystemBody).toHaveBeenLastCalledWith('earth', undefined)
    expect(useAppStore.getState().cameraMode).toBe('orbit')
    expect(useSelectionStore.getState().selectedId).toBeNull()
    goToOnboardingStep(99)
    expect(useOnboardingStore.getState().step).toBe(4)
  })

  it('replay returns to the previous view, mode and selection', () => {
    useUiStore.getState().togglePanel('settings')
    useAppStore.getState().setCameraMode('follow')
    useSelectionStore.getState().select('mars')
    replayOnboarding()
    expect(useUiStore.getState().openPanel).toBeNull()
    goToOnboardingStep(3)
    endOnboarding()
    expect(rig.setView).toHaveBeenLastCalledWith(here, 2.5)
    expect(useAppStore.getState().cameraMode).toBe('follow')
    expect(useSelectionStore.getState().selectedId).toBe('mars')
  })

  it('stays put when the user moved on to something else', () => {
    replayOnboarding()
    rig.setView.mockClear()
    endOnboarding({ stay: true })
    expect(rig.setView).not.toHaveBeenCalled()
  })

  it('does not fly when motion is reduced', () => {
    useAppStore.getState().updateSettings({ reducedMotion: true })
    replayOnboarding()
    expect(rig.setView).toHaveBeenLastCalledWith(expect.anything(), 0)
    useAppStore.getState().updateSettings({ reducedMotion: false })
  })

  it('works when localStorage is blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    })
    replayOnboarding()
    expect(() => endOnboarding()).not.toThrow()
  })
})
