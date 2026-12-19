import { z } from 'zod'
import { useEffect, useState } from 'react'
import type { Film, Mode, Summary } from '../../types/films'
export function localId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}
const rating = z.number().min(0.5).max(5).multipleOf(0.5)
const id = z.number().int().positive()
const base = { key: z.string().min(1), updated: z.number(), manual: z.boolean().optional() }
const identity = z.object({
  ...base,
  kind: z.literal('film'),
  title: z.string().min(1),
  year: z.number().int().nullable(),
  uri: z.string().optional(),
  director: z.string().optional(),
  language: z.string().optional(),
  attempt: z.string().optional(),
  merged: z
    .array(
      z.object({
        key: z.string(),
        title: z.string(),
        year: z.number().nullable(),
        uri: z.string().optional(),
        rating: rating.optional(),
        review: z.string().optional(),
      }),
    )
    .optional(),
  added: z.number(),
  tmdb: id.optional(),
  suggestion: z.object({ id, title: z.string(), year: z.number().nullable() }).optional(),
  failed: z.boolean().optional(),
  status: z.enum(['confirmed', 'automatic', 'review', 'unmatched', 'pending']),
  watched: z.boolean().optional(),
  liked: z.boolean().optional(),
  saved: z.boolean().optional(),
  rating: rating.optional(),
  review: z.string().optional(),
})
const credit = z.object({
  id: id.nullable().optional(),
  name: z.string(),
  role: z.string().nullable().optional(),
})
const meta = z.object({
  ...base,
  kind: z.literal('meta'),
  id,
  title: z.string(),
  year: z.number().nullable(),
  original: z.string().nullable(),
  language: z.string().nullable(),
  poster: z.string().nullable(),
  synopsis: z.string().nullable().optional(),
  backdrop: z.string().nullable().optional(),
  releaseDate: z.iso.date().nullable().optional(),
  enriched: z.boolean().optional(),
  runtime: z.number().positive().nullable().optional(),
  genres: z.array(z.string()).optional(),
  countries: z.array(z.string()).optional(),
  directors: z.array(credit).optional(),
  actors: z.array(credit).optional(),
})
export const curatorDefaults = {
  balance: 'Balanced' as 'Familiar' | 'Balanced' | 'Adventurous',
  language: '',
  decade: '',
  rewatches: false,
  prioritize: false,
  explore: true,
}
const schema = z.discriminatedUnion('kind', [
  z.object({
    ...base,
    kind: z.literal('curator'),
    settings: z.object({
      balance: z.enum(['Familiar', 'Balanced', 'Adventurous']),
      language: z.string(),
      decade: z.string(),
      rewatches: z.boolean(),
      prioritize: z.boolean(),
      explore: z.boolean(),
    }),
    dismissed: z.array(id),
    similar: z.array(id),
  }),
  identity,
  meta,
  z.object({
    ...base,
    kind: z.literal('diary'),
    sourceUri: z.string().optional(),
    reviewUri: z.string().optional(),
    film: z.string(),
    date: z.iso.date(),
    rewatch: z.boolean(),
    rating: rating.optional(),
    review: z.string().optional(),
    deleted: z.boolean().optional(),
  }),
  z.object({
    ...base,
    kind: z.literal('collection'),
    title: z.string().min(1),
    subtitle: z.string(),
    description: z.string(),
    created: z.number(),
    introduction: z.string().optional(),
    curator: z.string().optional(),
    closing: z.string().optional(),
    ready: z.boolean().optional(),
    theme: z.enum(['classic', 'midnight', 'silver', 'faded', 'auteur', 'celluloid']).optional(),
    layout: z.enum(['gallery', 'programme', 'collection']).optional(),
    coverType: z.enum(['poster', 'backdrop', 'type', 'montage']).optional(),
    position: z.enum(['top', 'center', 'bottom']).optional(),
    montage: z.array(z.string()).max(4).optional(),
    featured: z.string().optional(),
    opener: z.string().optional(),
    finale: z.string().optional(),
    chapters: z
      .array(
        z.object({ key: z.string(), title: z.string(), subtitle: z.string(), intro: z.string() }),
      )
      .optional(),
    items: z.array(
      z.object({
        film: z.string(),
        note: z.string(),
        heading: z.string().optional(),
        reason: z.string().optional(),
        reflection: z.string().optional(),
        chapter: z.string().optional(),
      }),
    ),
    cover: z.string().optional(),
  }),
  z.object({
    ...base,
    kind: z.literal('profile'),
    name: z.string(),
    view: z.enum(['list', 'grid']).optional(),
  }),
  z.object({
    ...base,
    kind: z.literal('annual'),
    year: z.string().regex(/^\d{4}$/),
    film: z.string(),
  }),
  z.object({ ...base, kind: z.literal('import'), summary: z.string() }),
])
export type Row = z.infer<typeof schema>
export type Identity = Extract<Row, { kind: 'film' }>
export type Metadata = Extract<Row, { kind: 'meta' }>
export type Entry = Extract<Row, { kind: 'diary' }>
export type Collection = Extract<Row, { kind: 'collection' }>
export const backup = z
  .object({ schema: z.literal(1), exported: z.iso.datetime(), records: z.array(schema) })
  .superRefine(({ records }, ctx) => {
    const keys = new Set(records.map((r) => r.key)),
      films = new Set(records.filter((r) => r.kind === 'film').map((r) => r.key))
    if (
      keys.size !== records.length ||
      records.some(
        (r) =>
          !r.key.startsWith(r.kind + ':') ||
          (r.kind === 'meta' && r.key !== 'meta:' + r.id) ||
          (r.kind === 'annual' && (r.key !== 'annual:' + r.year || !films.has(r.film))) ||
          (r.kind === 'diary' && !films.has(r.film)) ||
          (r.kind === 'collection' && r.items.some((i) => !films.has(i.film))),
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Invalid archive references' })
  })
const databases = new Map<Mode, Promise<IDBDatabase>>()
const channel =
  typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('cinematheque.personal')
    : null
const snapshots = new Map<Mode, Promise<Row[]>>()
function signal(mode: Mode, patch?: Map<string, Row | undefined>) {
  const previous = snapshots.get(mode)
  if (patch && previous) {
    snapshots.set(
      mode,
      previous.then((rows) => [
        ...rows.filter((row) => !patch.has(row.key)),
        ...Array.from(patch.values()).filter((row) => row !== undefined),
      ]),
    )
  } else snapshots.delete(mode)
  window.dispatchEvent(new Event('personal:' + mode))
}
channel?.addEventListener('message', (e) => signal(e.data))
export function fromSummary(s: Summary): Identity {
  return {
    kind: 'film',
    key: 'film:tmdb:' + s.id,
    title: s.title,
    year: s.year,
    tmdb: s.id,
    status: 'confirmed',
    updated: Date.now(),
    added: Date.now(),
  }
}
export function metadata(s: Summary): Metadata {
  return {
    kind: 'meta',
    key: 'meta:' + s.id,
    id: s.id,
    title: s.title,
    year: s.year,
    original: s.original,
    language: s.language,
    poster: s.poster?.path ?? null,
    updated: Date.now(),
  }
}
export function fullMetadata(detail: Film): Metadata {
  return {
    ...metadata(detail),
    synopsis: detail.synopsis ?? null,
    backdrop: detail.backdrop?.path ?? null,
    releaseDate: detail.releaseDate ?? null,
    runtime: detail.runtime,
    genres: detail.genres.map((g) => g.name),
    countries: detail.countries.map((c) => c.name),
    directors: detail.crew.filter((c) => c.role === 'Director'),
    actors: detail.cast,
    enriched: true,
  }
}
export function openRecords(
  name: string,
  version: number,
  initialize?: (store: IDBObjectStore) => void,
) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(name, version)
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore('records', { keyPath: 'key' })
      initialize?.(store)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
function database(mode: Mode) {
  let opening = databases.get(mode)
  if (!opening) {
    opening = openRecords('cinematheque.personal.' + mode, 1, (store) => {
      store.createIndex('kind', 'kind')
      store.createIndex('tmdb', 'tmdb')
      store.createIndex('date', 'date')
      const legacy = localStorage.getItem('cinematheque.watchlist.v1.' + mode)
      if (legacy) {
        let values: unknown
        try {
          values = JSON.parse(legacy)
        } catch {
          values = []
        }
        for (const v of Array.isArray(values) ? values : []) {
          if (!v || !Number.isSafeInteger(v.id) || v.id <= 0 || !v.title) continue
          store.put({ ...fromSummary(v), saved: true, updated: v.savedAt || Date.now() })
          store.put(metadata(v))
        }
      }
    })
    databases.set(mode, opening)
    opening.catch(() => databases.delete(mode))
  }
  return opening
}
async function fetchRows(mode: Mode): Promise<Row[]> {
  const db = await database(mode)
  return new Promise((ok, fail) => {
    const r = db.transaction('records').objectStore('records').getAll(IDBKeyRange.lowerBound('a'))
    r.onsuccess = () => ok(r.result)
    r.onerror = () => fail(r.error)
  })
}
export function read(mode: Mode) {
  let data = snapshots.get(mode)
  if (!data) {
    data = fetchRows(mode)
    snapshots.set(mode, data)
    data.catch(() => snapshots.delete(mode))
  }
  return data
}
// Reserved outside the archive key range. A snapshot and its edits commit together.
const recoveryKey = '!before-reconciliation'
export async function recovery(mode: Mode) {
  const db = await database(mode)
  return new Promise<string | undefined>((resolve, reject) => {
    const request = db.transaction('records').objectStore('records').get(recoveryKey)
    request.onsuccess = () => resolve(request.result?.json)
    request.onerror = () => reject(request.error)
  })
}
export async function change(
  mode: Mode,
  edit: (rows: Map<string, Row>) => void,
  keys?: string[],
  checkpoint?: 'save' | 'clear',
) {
  const db = await database(mode)
  return new Promise<void>((ok, fail) => {
    const tx = db.transaction('records', 'readwrite'),
      store = tx.objectStore('records')
    const patch = keys?.length ? new Map<string, Row | undefined>() : undefined
    function apply(values: Row[]) {
      try {
        const old = new Map<string, Row>(values.map((r: Row) => [r.key, r])),
          next = new Map(old)
        edit(next)
        if (checkpoint === 'save') {
          const snapshot = backup.parse({
            schema: 1,
            exported: new Date().toISOString(),
            records: values,
          })
          store.put({ key: recoveryKey, json: JSON.stringify(snapshot) })
        } else if (checkpoint === 'clear' || (!keys?.length && !next.size))
          store.delete(recoveryKey)
        for (const [key, r] of next)
          if (old.get(key) !== r) {
            store.put(r)
            patch?.set(key, r)
          }
        for (const key of old.keys())
          if (!next.has(key)) {
            store.delete(key)
            patch?.set(key, undefined)
          }
      } catch (e) {
        tx.abort()
        fail(e)
      }
    }
    if (keys?.length) {
      const values: Row[] = []
      let pending = keys.length
      for (const key of keys) {
        const req = store.get(key)
        req.onsuccess = () => {
          if (req.result) values.push(req.result)
          if (--pending === 0) apply(values)
        }
      }
    } else {
      const req = store.getAll(IDBKeyRange.lowerBound('a'))
      req.onsuccess = () => apply(req.result)
    }
    tx.oncomplete = () => {
      signal(mode, patch)
      channel?.postMessage(mode)
      ok()
    }
    tx.onabort = () => fail(tx.error ?? Error('Archive update interrupted'))
  })
}
export function useRecords(mode?: Mode) {
  const [rows, set] = useState<Row[]>([]),
    [error, fail] = useState('')
  useEffect(() => {
    let active = true
    if (!mode) return
    const reload = () => {
      read(mode)
        .then((v) => {
          if (active) set(v)
        })
        .catch(() => {
          if (active) fail('Local archive storage is unavailable.')
        })
    }
    reload()
    window.addEventListener('personal:' + mode, reload)
    return () => {
      active = false
      window.removeEventListener('personal:' + mode, reload)
    }
  }, [mode])
  return { rows, error }
}
export function mapped(rows: Map<string, Row>, s: Summary) {
  for (const r of rows.values()) if (r.kind === 'film' && r.tmdb === s.id) return r
  return fromSummary(s)
}
