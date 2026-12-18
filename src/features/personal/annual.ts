import { analyse, mean } from './analysis'
import type { Entry, Identity, Metadata, Row } from './store'
import type { Mode } from '../../types/films'
export type ArchiveData = {
  films: Identity[]
  diary: Entry[]
  meta: Map<number, Metadata>
  rows: Row[]
  mode: Mode
}
export const identity = (f: Identity) => f.tmdb ?? f.key
export const duration = (minutes: number) =>
  minutes
    ? (minutes >= 1440 ? Math.floor(minutes / 1440) + 'd ' : '') +
      Math.floor((minutes % 1440) / 60) +
      'h ' +
      (minutes % 60) +
      'm'
    : 'Unknown'
export function annual(
  films: Identity[],
  diary: Entry[],
  meta: Map<number, Metadata>,
  year: string,
) {
  const lookup = new Map(films.map((f) => [f.key, f]))
  const entries = diary.filter(
    (e) => !e.deleted && e.date.startsWith(year + '-') && lookup.has(e.film),
  )
  if (!entries.length) return
  const prior = new Set(
    diary.flatMap((e) => {
      const f = lookup.get(e.film)
      return f && !e.deleted && e.date.slice(0, 4) < year ? [identity(f)] : []
    }),
  )
  const keys = new Set(entries.map((e) => e.film))
  const scores = new Map<number | string, number[]>()
  const visits = new Map<number | string, number>()
  const returns = new Set<number | string>()
  const ratings: number[] = []
  for (const e of entries) {
    const id = identity(lookup.get(e.film)!)
    visits.set(id, (visits.get(id) ?? 0) + 1)
    if (e.rewatch) returns.add(id)
    if (e.rating) {
      ratings.push(e.rating)
      const list = scores.get(id) ?? []
      list.push(e.rating)
      scores.set(id, list)
    }
  }
  // Keep diary rows intact for viewing totals. Give every distinct film one vote in DNA.
  const data = analyse(
    films
      .filter((f) => keys.has(f.key))
      .map((f) => ({
        ...f,
        watched: true,
        liked: undefined,
        rating: mean(scores.get(identity(f)) ?? []) ?? undefined,
      })),
    entries,
    meta,
  )
  const { watched, ranked, knownViewings, recordedMinutes } = data
  const likedIds = new Set(films.filter((f) => f.liked).map(identity))
  const liked = watched.filter((f) => likedIds.has(identity(f)))
  const highest = ratings.reduce((a, b) => Math.max(a, b), 0)
  const top = watched.filter((f) => scores.get(identity(f))?.includes(highest))
  const revisited = watched.filter((f) => returns.has(identity(f)) || visits.get(identity(f))! > 1)
  const discoveries = watched.filter((f) => !prior.has(identity(f)) && !returns.has(identity(f)))
  const countries = ranked('Production countries'),
    languages = ranked('Original language')
  const covered = watched.filter((f) => meta.get(f.tmdb ?? 0)?.countries?.length)
  const active = ranked('Viewing month')
  const first = data.entries[0]!,
    latest = data.entries.at(-1)!
  const rewatches = entries.filter((e) => e.rewatch).length
  const average = mean(ratings)?.toFixed(2)
  const partial = knownViewings !== entries.length
  const stats = [
    ['Unique films', String(watched.length)],
    ['Viewings', String(entries.length)],
    [partial ? 'Known runtime' : 'Runtime', duration(recordedMinutes)],
    ['Rewatches', String(rewatches)],
    ['Rated entries', String(ratings.length)],
    ['Mean rating', average ? average + ' / 5' : '—'],
  ] as const
  return {
    year,
    ytd: year === String(new Date().getFullYear()),
    lookup,
    data,
    first,
    latest,
    visits,
    rewatches,
    stats,
    partial,
    rated: scores.size,
    average,
    liked,
    highest,
    top,
    revisited,
    discoveries,
    countries,
    languages,
    covered,
    active,
    days: new Set(entries.map((e) => e.date)).size,
  }
}
export type Annual = NonNullable<ReturnType<typeof annual>>
