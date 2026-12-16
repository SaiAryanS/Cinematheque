import { useEffect, useState } from 'react'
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

export function useWatchlist(mode: Mode | undefined) {
  const key = mode && 'cinematheque.watchlist.v1.' + mode
  const [saved, setSaved] = useState(() => {
    if (!key) return []
    try {
      return parseSaved(localStorage.getItem(key))
    } catch {
      return []
    }
  })
  useEffect(() => {
    if (!key) return
    try {
      const raw = localStorage.getItem(key)
      if (raw) {
        const clean = JSON.stringify(parseSaved(raw))
        if (raw !== clean) localStorage.setItem(key, clean)
      }
    } catch {
      // Read-only browsers may still display previously saved entries.
    }
  }, [key])
  const [warning, warn] = useState('')
  function toggle({ id, title, year, original, language, poster }: Summary) {
    if (!key) return
    const next = saved.some((s) => s.id === id)
      ? saved.filter((s) => s.id !== id)
      : [{ id, title, year, original, language, poster, savedAt: Date.now() }, ...saved]
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setSaved(next)
      warn('')
    } catch {
      warn('This browser could not update your saved films. Enable local storage or free up space.')
    }
  }
  return { saved, toggle, warning }
}
