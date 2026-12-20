import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { registerSystemDirectory } from '@/engine/camera'
import { registerPickSource } from '@/engine/picking'
import { MarkerField, type MarkerObject } from '@/features/objects'
import { useAppStore } from '@/stores/useAppStore'
import { displayedCreations, useCreationStore } from '@/stores/useCreationStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { isSkyActive } from '@/stores/useSkyStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CreatedStar } from '@/types/creation'
import { createdStarLabels } from '../labels'
import { StarGlowField } from '../view/StarGlowField'
import { systemDirectory } from '../directory'
import { isStar } from '../model/factory'

function useCreatedStars(): CreatedStar[] {
  const objects = useCreationStore((s) => s.objects)
  const draft = useCreationStore((s) => s.draft)
  return useMemo(() => displayedCreations({ objects, draft }).filter(isStar), [objects, draft])
}

/**
 * Sao tự tạo ở thang thiên hà: một điểm sáng (cộng sáng, vượt ngưỡng bloom) mỗi sao, chung một draw call, kích
 * thước theo quầng và độ sáng, mờ dần khi ở xa. Đăng ký danh bạ hệ sao cho camera. Đặt trong cảnh
 * chính (trước bloom).
 */
export function CreatedStarGlows() {
  const stars = useCreatedStars()
  const field = useMemo(() => new StarGlowField(), [])

  useEffect(() => {
    registerSystemDirectory(systemDirectory)
    return () => registerSystemDirectory(null)
  }, [])
  useEffect(() => field.setStars(stars), [field, stars])
  useEffect(() => () => field.dispose(), [field])

  useFrame(({ camera, gl }) => {
    const app = useAppStore.getState()
    field.update(
      camera,
      gl.getPixelRatio(),
      app.viewMode === 'solar-system' ? app.systemHost : null,
      app.settings.layers.stars,
    )
  })

  return <primitive object={field.group} />
}

/** Marker + nhãn + chọn của sao tự tạo ở thang thiên hà. Đặt trong OverlayLayer. */
export function CreatedStarMarkers() {
  const stars = useCreatedStars()
  const field = useMemo(
    () =>
      new MarkerField(
        stars.map((s): MarkerObject => ({
          id: s.id,
          name: s.name,
          kind: 'star',
          position: s.position,
          color: s.color,
          prominence: 0.7,
          sizeLy: 0,
        })),
        createdStarLabels,
      ),
    [stars],
  )

  useEffect(() => registerPickSource(() => field.candidates), [field])
  useEffect(() => () => field.dispose(), [field])

  useFrame((state, delta) => {
    const ui = useUiStore.getState()
    const app = useAppStore.getState()
    const sel = useSelectionStore.getState()
    field.update(state, delta, {
      active: ui.phase === 'explore' && !ui.uiHidden && !isSkyActive(),
      hiddenId: app.viewMode === 'solar-system' ? app.systemHost : null,
      layers: app.settings.layers,
      selectedId: sel.selectedId,
      hoveredId: sel.hoveredId,
    })
  })

  return <points geometry={field.geometry} material={field.material} frustumCulled={false} />
}
