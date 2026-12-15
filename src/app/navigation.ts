import { focusObject } from '@/features/objects'

/**
 * Focus mọi loại đối tượng theo id (thiên thể danh mục, hành tinh, vệ tinh).
 * Hệ Mặt Trời nối vào ở bước sau.
 */
export function focusAny(id: string) {
  focusObject(id)
}
