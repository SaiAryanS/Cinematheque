import { change, mapped, metadata, useRecords } from '../personal/store'
import { useMemo, useState, useEffect } from 'react'
import type { Mode, Summary } from '../../types/films'

type Entry = Summary & { savedAt: number }
const lifetime = 150 * 86400000
export function parseSaved(raw: string | null): Entry[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(list)) return []
    const now = Date.now()
    const valid: Entry[] = list.filter(
      (e) =>
        e &&
        Number.isSafeInteger(e.id) &&
        e.id > 0 &&
        typeof e.title === 'string' &&
        (e.year === null || Number.isInteger(e.year)) &&
        (e.language === null || typeof e.language === 'string') &&
        (e.original === null || typeof e.original === 'string') &&
        (e.poster === null || typeof e.poster?.path === 'string') &&
        Number.isFinite(e.savedAt) &&
        e.savedAt <= now &&
        now - e.savedAt < lifetime,
    )
    return Array.from(new Map(valid.map((item) => [item.id, item])).values())
  } catch {
    return []
  }
}

// A tab may reload between a bookmark click and IndexedDB's commit callback.
async function commitBookmark(mode: Mode, s: Summary, selected: boolean, time: number) {
  const key = 'cinematheque.pending.' + mode + '.' + s.id
  const payload = JSON.stringify({ s, selected, time })
  await change(mode, (records) => {
    const f = mapped(records, s)
    if (records.has(f.key) && f.updated > time) return
    for (const row of records.values()) {
      if (
        row.kind === 'film' &&
        row.tmdb === s.id &&
        row.saved &&
        row.key !== f.key &&
        row.updated <= time
      ) {
        records.set(row.key, { ...row, manual: true, saved: false, updated: time })
      }
    }
    records.set(f.key, { ...f, manual: true, saved: selected, updated: time })
    const m = metadata(s)
    if (!records.has(m.key)) records.set(m.key, m)
  })
  if (sessionStorage.getItem(key) === payload) sessionStorage.removeItem(key)
}
export function useWatchlist(mode: Mode | undefined) {
  const { rows, error } = useRecords(mode)
  const [warning, warn] = useState('')
  const saved = useMemo(() => {
    const metadataById = new Map(rows.filter((r) => r.kind === 'meta').map((r) => [r.id, r]))
    const seen = new Set<number>()
    return rows
      .filter((r) => r.kind === 'film')
      .filter((r) => r.saved && r.tmdb)
      .sort((a, b) => b.updated - a.updated)
      .filter((r) => {
        if (seen.has(r.tmdb!)) return false
        seen.add(r.tmdb!)
        return true
      })
      .map((r) => {
        const m = metadataById.get(r.tmdb!)
        return {
          id: r.tmdb!,
          title: r.title,
          year: r.year,
          poster: m?.poster ? { path: m.poster } : null,
          language: m?.language ?? null,
          original: m?.original ?? null,
          savedAt: r.updated,
        }
      })
  }, [rows])
  useEffect(() => {
    if (!mode) return
    try {
      for (const key of Object.keys(sessionStorage)) {
        if (!key.startsWith('cinematheque.pending.' + mode + '.')) continue
        const { s, selected, time } = JSON.parse(sessionStorage.getItem(key)!)
        void commitBookmark(mode, s, selected, time).catch(() =>
          warn('Could not finish saving the bookmark.'),
        )
      }
    } catch {
      queueMicrotask(() => warn('Could not recover pending bookmarks.'))
    }
  }, [mode])
  function toggle(s: Summary) {
    if (!mode) return
    const selected = !saved.some((f) => f.id === s.id),
      time = Date.now()
    try {
      sessionStorage.setItem(
        'cinematheque.pending.' + mode + '.' + s.id,
        JSON.stringify({ s, selected, time }),
      )
    } catch {
      /* IndexedDB can still accept the write. */
    }
    void commitBookmark(mode, s, selected, time).catch(() => warn('Could not save your change.'))
  }
  return { saved, toggle, warning: warning || error }
}
