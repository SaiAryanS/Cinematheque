import { openRecords } from '../personal/store'
import type { Mode, Summary } from '../../types/films'
import type { Analysis, Swatch } from './palette'

export type Source = {
  film?: Pick<Summary, 'id' | 'title' | 'year'>
  mode?: Mode
  kind: 'poster' | 'backdrop' | 'upload'
  path: string
  upload?: Blob
}
export type Palette = {
  key: string
  name: string
  source: Source
  analysis: Analysis
  size: number
  colours: Swatch[]
  created: number
  updated: number
}
let opening: Promise<IDBDatabase> | undefined
export async function library(action?: Palette | string) {
  opening ??= openRecords('cinematheque.colour', 1)
  const db = await opening.catch((e) => {
    opening = undefined
    throw e
  })
  return new Promise<Palette[]>((resolve, reject) => {
    const tx = db.transaction('records', action ? 'readwrite' : 'readonly')
    const table = tx.objectStore('records')
    if (typeof action === 'string') table.delete(action)
    else if (action) table.put(action)
    const rows = table.getAll()
    tx.oncomplete = () => resolve((rows.result as Palette[]).sort((a, b) => b.updated - a.updated))
    tx.onabort = () => reject(tx.error)
  })
}
export function keyForPalette() {
  return 'palette:' + Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
}
