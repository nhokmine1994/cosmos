import { setLang } from '@/i18n'
import { useAppStore } from '@/stores/useAppStore'

/**
 * Đồng bộ `settings.language` → module i18n. Gọi đồng bộ trong subscribe của Zustand, tức là
 * trước khi React vẽ lại, nên mọi `t()` trong lần vẽ kế tiếp đã dùng ngôn ngữ mới.
 */
setLang(useAppStore.getState().settings.language)
useAppStore.subscribe((s) => setLang(s.settings.language))
