import { useEffect } from 'react'
import { OnboardingCard } from '@/components/overlays/OnboardingCard'
import { ONBOARDING_STEPS } from '@/features/onboarding'
import { useKeyLabel } from '@/hooks/useKeyLabel'
import { useCoarsePointer, useLayout } from '@/hooks/useLayout'
import { useOnboardingStore } from '@/stores/useOnboardingStore'
import { useUiStore } from '@/stores/useUiStore'
import { AppFacts } from './AppFacts'
import { endOnboarding, goToOnboardingStep } from './onboarding'

/** Ghép thẻ giới thiệu với store, phím tắt đang gán và loại con trỏ của thiết bị. */
export function AppOnboarding() {
  const index = useOnboardingStore((s) => s.step)
  const coarse = useCoarsePointer()
  const layout = useLayout()
  const factsOpen = useUiStore((s) => s.factsOpen)
  const key = useKeyLabel()
  const step = ONBOARDING_STEPS[index]

  // Mở một bảng (vd. "Sửa" trong menu chuột phải) = đã bắt đầu dùng app: nhường chỗ cho bảng đó.
  useEffect(
    () =>
      useUiStore.subscribe((s) => {
        if (s.openPanel) endOnboarding({ stay: true })
      }),
    [],
  )

  const card = (
    <OnboardingCard
      step={index}
      count={ONBOARDING_STEPS.length}
      title={step.title()}
      body={step.body()}
      hints={coarse ? step.touch() : step.mouse(key)}
      factsHint={step.factsButton?.({ corner: layout === 'portrait' ? 'top' : 'bottom', coarse })}
      onBack={() => goToOnboardingStep(index - 1)}
      onNext={() =>
        index === ONBOARDING_STEPS.length - 1 ? endOnboarding() : goToOnboardingStep(index + 1)
      }
      onSkip={() => endOnboarding()}
    />
  )
  return (
    <>
      {/* Bấm thử nút ? giữa chừng: thẻ nhường chỗ cho bảng, đóng bảng thì hiện lại đúng chặng. */}
      {!factsOpen && card}
      {step.factsButton && <AppFacts spotlight />}
    </>
  )
}
