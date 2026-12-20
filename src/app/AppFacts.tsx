import { useEffect, useRef, useState } from 'react'
import { FactsButton } from '@/components/facts/FactsButton'
import { FactsPanel } from '@/components/facts/FactsPanel'
import { getCameraRig } from '@/engine/camera'
import { getSystemNavigator } from '@/engine/camera/systemScale'
import {
  answer,
  placeKey,
  placeOf,
  question,
  sourcesOf,
  topicsFor,
  type Place,
} from '@/features/facts'
import { useFactsHint } from '@/hooks/useFactsHint'
import { t } from '@/i18n'
import { useUiStore } from '@/stores/useUiStore'
import { objectName } from './objectInfo'

/** Chu kỳ đọc góc nhìn (ms): đủ nhanh để thấy đổi ngay, không cần chạy theo từng frame. */
const PLACE_REFRESH_MS = 400

const STUDIO: Place = { kind: 'studio' }

function readPlace(): Place {
  const view = getCameraRig()?.getView()
  if (!view) return { kind: 'galaxy' }
  return placeOf(view, (id) => getSystemNavigator()?.focusDistance(id) ?? 0)
}

/** Nơi đang xem; chỉ render lại khi sang nơi khác. */
function usePlace(): Place {
  const [place, setPlace] = useState(readPlace)
  useEffect(() => {
    const tick = () =>
      setPlace((prev) => {
        const next = readPlace()
        return placeKey(next) === placeKey(prev) ? prev : next
      })
    const id = setInterval(tick, PLACE_REFRESH_MS)
    return () => clearInterval(id)
  }, [])
  const creating = useUiStore((s) => s.openPanel === 'create')
  return creating ? STUDIO : place
}

function placeName(place: Place): string {
  switch (place.kind) {
    case 'galaxy':
      return t('Thiên hà Milky Way', 'The Milky Way')
    case 'galactic-center':
      return t('Lõi thiên hà', 'Galactic centre')
    case 'deep-sky':
      return t('Sao và tinh vân', 'Stars and nebulae')
    case 'solar-system':
      return t('Hệ Mặt Trời', 'Solar System')
    case 'body':
      return objectName(place.body) ?? place.body
    case 'earth-ground':
      return t('Mặt đất Trái Đất', "Earth's surface")
    case 'exoplanets':
      return `${t('Hệ', 'System')} ${objectName(place.host) ?? ''}`
    case 'studio':
      return 'Creation Studio'
  }
}

/**
 * Kiến thức nhanh: nút ở góc theo nơi đang xem; chỉ mở khi người dùng bấm.
 * `spotlight`: làm nổi nút khi phần giới thiệu đang chỉ vào nó.
 */
export function AppFacts({ spotlight = false }: { spotlight?: boolean }) {
  const open = useUiStore((s) => s.factsOpen)
  const setOpen = useUiStore((s) => s.setFactsOpen)
  const place = usePlace()
  const hint = useFactsHint(spotlight)
  const button = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(open)

  // Đóng khi đang ở trong bảng (ESC, nút ×): trả tiêu điểm về nút để dùng tiếp bằng bàn phím.
  useEffect(() => {
    if (wasOpen.current && !open && document.activeElement === document.body)
      button.current?.focus({ preventScroll: true })
    wasOpen.current = open
  }, [open])

  return (
    <>
      <FactsButton
        ref={button}
        place={place}
        placeName={placeName(place)}
        open={open}
        spotlight={spotlight || hint}
        hint={hint}
        onToggle={() => setOpen(!open)}
      />
      {open && (
        <FactsPanel
          placeKey={placeKey(place)}
          placeName={placeName(place)}
          items={topicsFor(place).map((topic) => ({
            id: topic.id,
            question: question(topic),
            answer: answer(topic),
            sources: sourcesOf(topic),
          }))}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
