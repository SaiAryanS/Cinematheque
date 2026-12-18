import { interpret } from './identity'
import type { Identity, Entry, Metadata } from './store'
export type Group = {
  count: number
  ratings: number[]
  films: string[]
  records: Identity[]
  id?: number
  label: string
}
export function analyse(films: Identity[], diary: Entry[], meta: Map<number, Metadata>) {
  // Coalesce only the analytics projection. Never rewrite source identities or diary rows.
  const unique = new Map<number | string, Identity>()
  for (const film of films) {
    if (!film.watched) continue
    const key = film.tmdb ?? film.key
    const old = unique.get(key)
    if (!old) {
      unique.set(key, film)
      continue
    }
    const [preferred, other] =
      Number(film.manual ?? false) > Number(old.manual ?? false) ||
      (!!film.manual === !!old.manual && film.updated > old.updated)
        ? [film, old]
        : [old, film]
    unique.set(key, {
      ...preferred,
      rating: preferred.rating ?? other.rating,
      liked: preferred.liked || other.liked,
      status: other.status === 'confirmed' ? 'confirmed' : preferred.status,
    })
  }
  const watched = [...unique.values()]
  const groups = new Map<string, Map<string, Group>>()
  function add(section: string, label: string, f: Identity, id?: number | null) {
    const group = groups.get(section) ?? new Map<string, Group>()
    groups.set(section, group)
    const key = id ? '#' + id : label
    const value: Group = group.get(key) ?? {
      label,
      id: id ?? undefined,
      count: 0,
      ratings: [],
      films: [],
      records: [],
    }
    if ((section === 'Directors' || section === 'Actors') && value.records.at(-1) === f) return
    value.records.push(f)
    value.count++
    value.films.push(f.title)
    if (f.rating) value.ratings.push(f.rating)
    group.set(key, value)
  }
  let minutes = 0,
    coverage = 0
  for (const f of watched) {
    const m = meta.get(f.tmdb ?? 0)
    if (m?.runtime) {
      minutes += m.runtime
      coverage++
    }
    const year = f.year ?? m?.year
    if (year) {
      add('Release decade', Math.floor(year / 10) * 10 + 's', f)
      add('Release year', String(year), f)
    }
    if (f.rating) add('Ratings', String(f.rating), f)
    if (m?.language) add('Original language', m.language, f)
    for (const g of new Set(m?.genres)) add('Genres', g, f)
    for (const c of new Set(m?.countries)) add('Production countries', c, f)
    for (const d of m?.directors ?? []) add('Directors', d.name, f, d.id)
    for (const a of m?.actors ?? []) add('Actors', a.name, f, a.id)
  }
  const byKey = new Map(films.map((f) => [f.key, f])),
    entries = diary
      .filter((e) => !e.deleted)
      .sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key))
  let recordedMinutes = 0,
    knownViewings = 0
  for (const e of entries) {
    const f = byKey.get(e.film)
    if (!f) continue
    add('Viewing year', e.date.slice(0, 4), f)
    add('Viewing month', e.date.slice(0, 7), f)
    const runtime = meta.get(f.tmdb ?? 0)?.runtime
    if (runtime) {
      recordedMinutes += runtime
      knownViewings++
    }
  }
  const cache = new Map<string, [string, Group][]>()
  function ranked(name: string) {
    let result = cache.get(name)
    if (!result) {
      result = Array.from(groups.get(name)?.values() ?? [])
        .sort(
          (a, b) =>
            b.count - a.count || a.label.localeCompare(b.label) || (a.id ?? 0) - (b.id ?? 0),
        )
        .map((g): [string, Group] => [g.label, g])
      cache.set(name, result)
    }
    return result.slice()
  }
  const affinities = interpret(watched, meta)
  return { watched, entries, minutes, coverage, knownViewings, recordedMinutes, ranked, affinities }
}
export const mean = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : null)
