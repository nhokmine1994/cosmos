/**
 * Kho khoá–giá trị tối giản trên IndexedDB (một database, một object store). Không có IndexedDB
 * (vd. chế độ riêng tư cũ) → mọi hàm trả null / bỏ qua, app vẫn chạy, chỉ không lưu.
 */
const DB_NAME = 'cosmos'
const STORE = 'kv'
const DB_VERSION = 1

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null)
      return
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return dbPromise
}

function run<T>(
  mode: IDBTransactionMode,
  op: (s: IDBObjectStore) => IDBRequest,
): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) {
          resolve(null)
          return
        }
        try {
          const req = op(db.transaction(STORE, mode).objectStore(STORE))
          req.onsuccess = () => resolve((req.result as T) ?? null)
          req.onerror = () => resolve(null)
        } catch {
          resolve(null)
        }
      }),
  )
}

export function idbGet<T>(key: string): Promise<T | null> {
  return run<T>('readonly', (s) => s.get(key))
}

export async function idbSet(key: string, value: unknown): Promise<boolean> {
  const ok = await run<IDBValidKey>('readwrite', (s) => s.put(value, key))
  return ok !== null
}

export async function idbDelete(key: string): Promise<void> {
  await run('readwrite', (s) => s.delete(key))
}

/** IndexedDB có dùng được không (để báo người dùng khi không lưu được). */
export async function idbAvailable(): Promise<boolean> {
  return (await openDb()) !== null
}
