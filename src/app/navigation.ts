import { getCameraRig } from '@/engine/camera'
import { focusCreated } from '@/features/creation/actions'
import { focusExo } from '@/features/exoplanets'
import { focusGaiaStar } from '@/features/nearby-stars'
import { focusObject, getCatalogObject, selectObject } from '@/features/objects'
import { BODY_INDEX } from '@/features/solar-system'
import { useAppStore } from '@/stores/useAppStore'

/** Đối tượng thuộc Hệ Mặt Trời (hành tinh, vệ tinh, Mặt Trời). */
export function isSystemBody(id: string): boolean {
  return BODY_INDEX.has(id)
}

/**
 * Focus mọi loại đối tượng theo id: thiên thể danh mục bay trong thang thiên hà; hành tinh / vệ tinh
 * bay vào Hệ Mặt Trời; đối tượng tự tạo bay vào hệ của sao chủ; sao có
 * hành tinh thật thì vào thẳng hệ của nó. Mặt Trời: đang ở trong hệ thì quay quanh nó trong hệ, ngoài hệ thì như sao.
 */
export function focusAny(id: string) {
  const rig = getCameraRig()
  if (!rig) return
  if (focusCreated(id)) return
  if (focusExo(id)) return
  if (focusGaiaStar(id)) return
  const inSystem = rig.scale() === 'system'
  if (isSystemBody(id) && (id !== 'sun' || inSystem || !getCatalogObject(id))) {
    selectObject(id)
    rig.focusSystemBody(id)
    return
  }
  focusObject(id)
}

/**
 * Theo dõi (Follow) một đối tượng: bay tới đối tượng và bật chế độ Follow
 * (khoá điểm nhìn vào đối tượng; trong hệ sao camera xoay theo chuyển động quỹ đạo).
 */
export function followAny(id: string) {
  focusAny(id)
  useAppStore.getState().setCameraMode('follow')
}

/** Khoảng cách nhìn toàn hệ (AU): thấy trọn quỹ đạo Sao Hải Vương (30 AU). */
const SYSTEM_OVERVIEW_AU = 55

/** Từ thang thiên hà bay thẳng vào Hệ Mặt Trời, dừng ở góc nhìn toàn hệ. */
export function enterSolarSystem() {
  getCameraRig()?.focusSystemBody('sun', SYSTEM_OVERVIEW_AU)
}
