import { useEffect, useState } from 'react'
import { getCameraRig } from '@/engine/camera'
import { DATA_CLASS_LABEL, selectObject, toggleBookmark } from '@/features/objects'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { focusAny, followAny } from './navigation'

/** Chu kỳ cập nhật khoảng cách tới camera (ms) — đủ mượt cho chữ, không re-render mỗi frame. */
export const CAMERA_DISTANCE_REFRESH_MS = 250
/** 1 đơn vị cảnh = 100 năm ánh sáng. */
const LY_PER_UNIT = 100

/** Khoảng cách (ly) từ camera tới một điểm trong thiên hà, làm mới định kỳ. */
export function useCameraDistanceLy(position: readonly [number, number, number] | undefined) {
  const [distance, setDistance] = useState<number | null>(null)
  useEffect(() => {
    if (!position) return
    const tick = () => {
      const pose = getCameraRig()?.getPose()
      if (!pose) return
      const [x, y, z] = pose.position
      setDistance(Math.hypot(x - position[0], y - position[1], z - position[2]) * LY_PER_UNIT)
    }
    tick()
    const id = setInterval(tick, CAMERA_DISTANCE_REFRESH_MS)
    return () => clearInterval(id)
  }, [position])
  return distance
}

/** Phần khung chung của Inspector: thu gọn, đóng, Focus, Yêu thích. */
export function useInspectorChrome(id: string, name: string) {
  const collapsed = useSelectionStore((s) => s.inspectorCollapsed)
  const setCollapsed = useSelectionStore((s) => s.setInspectorCollapsed)
  const bookmarked = useLibraryStore((s) => s.bookmarks.includes(id))
  return {
    collapsed,
    bookmarked,
    dataClassLabels: DATA_CLASS_LABEL,
    onToggleCollapsed: () => setCollapsed(!collapsed),
    onClose: () => selectObject(null),
    onFocus: () => focusAny(id),
    onFollow: () => followAny(id),
    onToggleBookmark: () => toggleBookmark(id, name),
  }
}
