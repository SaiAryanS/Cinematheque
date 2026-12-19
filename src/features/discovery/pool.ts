import { get } from '../../data/films'
import type { Film, Mode, Results, Summary, Profile } from '../../types/films'
import { leads, type Concept } from './vocabulary'

export type Query = {
  movie?: number
  feed?: 'recommendations' | 'similar'
  keyword?: string
  cast?: number
  director?: number
  crew?: number
  country?: string
  language?: string
  genre?: number
  start?: number
  end?: number
  minimum?: number
  maximum?: number
  page?: number
  rated?: boolean
}
export type Balance = 'Familiar' | 'Balanced' | 'Adventurous'
const recent = new Set<number>()
export function presented(ids: number[]) {
  for (const id of ids) {
    recent.delete(id)
    recent.add(id)
    if (recent.size > 64) recent.delete(recent.values().next().value!)
  }
}
export const seenRecently = (id: number) => recent.has(id)
let round = 0
export function vary(base: Query, themes: Concept[] = [], balance: Balance = 'Balanced'): Query[] {
  const n = round++ % 12
  const page = balance === 'Familiar' ? 1 : 1 + (n % (balance === 'Adventurous' ? 4 : 3))
  const keywords = themes.flatMap((t) => leads[t])
  if (!keywords.length)
    return [base, { ...base, rated: true, page }, { ...base, page: page === 1 ? 2 : page }]
  return [0, 1, 2].slice(0, keywords.length).map((i) => ({
    ...base,
    keyword: keywords[(i + n) % keywords.length],
    page: i === 0 ? page : 1,
    rated: i === 2,
  }))
}
export async function pool(queries: Query[], mode: Mode, signal: AbortSignal) {
  const lists: Summary[][] = []
  const related = new Map<number, number>()
  let partial = false
  if (mode === 'live') {
    const paths = new Set<string>()
    for (const q of queries) {
      if (q.director) {
        paths.add('people/' + q.director)
        continue
      }
      const params = new URLSearchParams()
      for (const [k, v] of Object.entries(q)) if (v !== undefined) params.set(k, String(v))
      paths.add('discovery?' + params)
    }
    const queue = [...paths].slice(0, 6).map((path, i) => ({ path, i }))
    async function worker() {
      while (queue.length) {
        signal.throwIfAborted()
        const { path, i } = queue.shift()!
        try {
          const films = path.startsWith('people/')
            ? (await get<Profile>(path, signal)).films
                .sort((a, b) => Number(recent.has(a.id)) - Number(recent.has(b.id)))
                .slice(0, 20)
            : (await get<Results>(path, signal)).films
          lists[i] = films
          const movie = Number(new URLSearchParams(path.split('?')[1]).get('movie'))
          if (movie) for (const f of films) if (f.id !== movie) related.set(f.id, movie)
        } catch {
          signal.throwIfAborted()
          partial = true
          lists[i] = []
        }
      }
    }
    await Promise.all([worker(), worker()])
  }
  signal.throwIfAborted()
  const unique = new Map<number, Summary>()
  for (let i = 0; i < 20; i++)
    for (const list of lists) {
      const f = list[i]
      if (f && !unique.has(f.id)) unique.set(f.id, f)
    }
  return {
    related,
    films: [...unique.values()].sort((a, b) => Number(recent.has(a.id)) - Number(recent.has(b.id))),
    partial,
  }
}

type Traits = Pick<Film, 'id' | 'crew' | 'countries' | 'genres' | 'votes' | 'year' | 'language'>
export function overlap(f: Traits, g: Traits) {
  return (
    (f.crew.some(
      (d) =>
        d.role === 'Director' && d.id && g.crew.some((c) => c.role === 'Director' && c.id === d.id),
    )
      ? 3
      : 0) +
    (f.language && f.language === g.language ? 0.6 : 0) +
    (f.year && g.year && Math.floor(f.year / 10) === Math.floor(g.year / 10) ? 0.6 : 0) +
    (f.countries.some((c) => g.countries.some((d) => c.code === d.code)) ? 0.6 : 0) +
    (f.genres.some((c) => g.genres.some((d) => c.id === d.id)) ? 0.7 : 0) +
    (f.votes && g.votes && Math.floor(Math.log10(f.votes)) === Math.floor(Math.log10(g.votes))
      ? 0.5
      : 0)
  )
}
// Only promote outside choices within a small relevance band of the leading match.
export function diverse<T>(
  items: T[],
  film: (item: T) => Traits,
  score: (item: T) => number,
  museum: (id: number) => boolean,
  count: number,
  balance: Balance = 'Balanced',
  prior: Traits[] = [],
) {
  const remaining = items.map((item) => ({
    item,
    f: film(item),
    base: score(item) + Math.random() * 0.45,
  }))
  const chosen: T[] = []
  const selected = [...prior]
  const factor = balance === 'Adventurous' ? 1.35 : balance === 'Familiar' ? 0.35 : 0.8
  while (remaining.length && chosen.length < count) {
    const outside = selected.filter((f) => !museum(f.id)).length
    const prefer = outside < Math.round((selected.length + 1) * 0.78)
    const best = Math.max(...remaining.map((r) => r.base))
    const value = ({ base, f }: (typeof remaining)[number]) =>
      base -
      (recent.has(f.id) ? 4 : 0) +
      (prefer && !museum(f.id) && base >= best - 3 ? 3.2 : 0) -
      factor * Math.max(0, ...selected.map((g) => overlap(f, g)))
    const winner = remaining.reduce((a, b) => (value(a) >= value(b) ? a : b))
    chosen.push(winner.item)
    selected.push(winner.f)
    remaining.splice(remaining.indexOf(winner), 1)
  }
  return chosen
}
