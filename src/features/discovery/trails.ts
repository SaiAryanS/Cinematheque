import { openRecords } from '../personal/store'
import type { Mode } from '../../types/films'
import type { Point, Sky, Proof } from './constellation'

export type Stop = Point & { via?: Pick<Proof, 'kind' | 'type' | 'explanation'> }
export type Trail = { key: string; name: string; sky: Sky; steps: Stop[]; updated: number }
export async function trails(mode: Mode, action?: Trail | string) {
  const db = await openRecords('cinematheque.trails.' + mode, 1)
  try {
    return await new Promise<Trail[]>((resolve, reject) => {
      const tx = db.transaction('records', action ? 'readwrite' : 'readonly')
      const table = tx.objectStore('records')
      if (typeof action === 'string') table.delete(action)
      else if (action) table.put(action)
      const all = table.getAll()
      tx.oncomplete = () => resolve((all.result as Trail[]).sort((a, b) => b.updated - a.updated))
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
