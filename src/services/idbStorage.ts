import type { StateStorage } from 'zustand/middleware'
import { idbDelete, idbGet, idbSet } from './idb'

/**
 * Storage cho zustand `persist` trên IndexedDB. Lần đầu: nếu IndexedDB chưa có khoá mà localStorage
 * có (bản cũ trước Phase 5) thì dùng bản đó và chuyển sang IndexedDB. IndexedDB không dùng được
 * → rơi về localStorage.
 */
export const idbStorage: StateStorage = {
  getItem: async (name) => {
    const value = await idbGet<string>(name)
    if (value !== null) return value
    const legacy = safeLocal(() => localStorage.getItem(name))
    if (legacy && (await idbSet(name, legacy))) safeLocal(() => localStorage.removeItem(name))
    return legacy ?? null
  },
  setItem: async (name, value) => {
    if (!(await idbSet(name, value))) safeLocal(() => localStorage.setItem(name, value))
  },
  removeItem: async (name) => {
    await idbDelete(name)
    safeLocal(() => localStorage.removeItem(name))
  },
}

function safeLocal<T>(fn: () => T): T | null {
  try {
    return fn()
  } catch {
    return null
  }
}
