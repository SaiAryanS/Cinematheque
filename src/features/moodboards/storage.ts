import { openRecords } from '../personal/store'
import type { Board } from './board'
let opening: Promise<IDBDatabase> | undefined
const boards = () => IDBKeyRange.bound('board:', 'board:~')
export async function store(action?: Board | string) {
  opening ??= openRecords('cinematheque.moodboards', 1)
  const db = await opening.catch((error) => {
    opening = undefined
    throw error
  })
  return new Promise<Board[]>((resolve, reject) => {
    const tx = db.transaction('records', action ? 'readwrite' : 'readonly')
    const table = tx.objectStore('records')
    const assets = new Set<string>()
    if (typeof action === 'string') table.delete(action)
    else if (action) {
      const items = action.items.map((item) => {
        if (item.kind !== 'Image' || !item.source.upload) return item
        const { upload, ...source } = item.source
        if (!assets.has(source.path)) {
          assets.add(source.path)
          const exists = table.getKey(source.path)
          exists.onsuccess = () => {
            if (!exists.result) table.put({ key: source.path, upload })
          }
        }
        return { ...item, source }
      })
      table.put({ ...action, items })
    }
    const all = table.getAll(boards())
    const rows: Board[] = []
    all.onsuccess = () => {
      rows.push(...all.result)
      const refs = new Map<string, ((file: Blob) => void)[]>()
      for (const board of rows)
        for (const item of board.items) {
          if (item.kind !== 'Image' || item.source.kind !== 'upload') continue
          const path = item.source.path
          const uses = refs.get(path) ?? []
          uses.push((file) => {
            item.source.upload = file
          })
          refs.set(path, uses)
        }
      for (const [path, uses] of refs) {
        const file = table.get(path)
        file.onsuccess = () => {
          if (file.result) for (const apply of uses) apply(file.result.upload)
        }
      }
      if (action) {
        const keys = table.getAllKeys(IDBKeyRange.bound('asset:', 'asset:~'))
        keys.onsuccess = () => {
          for (const k of keys.result) if (!refs.has(String(k))) table.delete(k)
        }
      }
    }
    tx.onabort = () => reject(tx.error)
    tx.oncomplete = () => resolve(rows.sort((a, b) => b.updated - a.updated))
  })
}
