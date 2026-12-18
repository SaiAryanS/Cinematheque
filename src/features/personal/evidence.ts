import { filmUrl, normal } from './importer'
import type { Identity } from './store'

export function label(s: string) {
  return normal(
    s
      .normalize('NFKD')
      .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
      .replace(/['’‘ʼ]/gu, '')
      .replace(/&/g, ' and '),
  )
}
const variant = (s: string) =>
  s
    .replace(/^(the|an|a) /, '')
    .replace(/ (the|an|a)$/, '')
    .replaceAll(' ', '')
export type Candidate = {
  id: number
  title: string
  year: number | null
  original?: string | null
  alternateTitles?: string[]
  language?: string | null
  directors?: { name: string }[]
  crew?: { name: string; role: string | null }[]
}
export function evidence(f: Identity, c: Candidate) {
  const title = label(f.title)
  const names = [c.title, c.original, ...(c.alternateTitles ?? [])].map((t) => label(t ?? ''))
  const index = title ? names.indexOf(title) : -1
  const exact = index >= 0
  const similar =
    !exact && variant(title).length >= 5 && names.some((n) => variant(n) === variant(title))
  const delta = c.year && f.year ? Math.abs(c.year - f.year) : Infinity
  const directors = c.directors ?? c.crew?.filter((d) => d.role === 'Director') ?? []
  const director = !!f.director && directors.some((d) => label(d.name) === label(f.director!))
  const code = f.language?.toLowerCase()
  const language = !!code && code === c.language
  const conflict = !!(
    (f.director && directors.length && !director) ||
    (code?.length === 2 && c.language && !language)
  )
  const score =
    (exact ? 70 : similar ? 53 : 0) +
    (delta === 0 ? 30 : delta === 1 ? 10 : 0) +
    (director ? 32 : 0) +
    (language ? 10 : 0) -
    (conflict ? 50 : 0)
  const reason = [
    exact
      ? index === 0
        ? 'Same title'
        : index === 1
          ? 'Original title matches'
          : 'Alternate title matches'
      : similar
        ? 'Title variation'
        : 'Different title',
    delta === 0 ? 'same year' : delta === 1 ? 'one year apart' : 'year differs or unknown',
    director && 'director matches',
    language && 'language matches',
    conflict && 'credits or language conflict',
  ]
    .filter(Boolean)
    .join(' · ')
  return { score, reason, exact, delta, director, language, similar, conflict }
}
export function rank<T extends Candidate>(f: Identity, choices: T[]) {
  return [...new Map(choices.map((c) => [c.id, c])).values()]
    .map((c) => ({ c, ...evidence(f, c) }))
    .sort((a, b) => b.score - a.score)
}
export function winner(f: Identity, choices: Candidate[], partial = false) {
  const [best, second] = rank(f, choices)
  if (!best || best.conflict || best.delta > 1 || (!best.exact && !best.similar)) return
  if (second && best.score - second.score < 16) return
  if ((best.delta || best.similar) && !best.director) return
  if (f.director && !best.director) return
  // Truncated common-title searches and very short names need independent evidence.
  const name = label(f.title)
  if (!best.director && (name.length < 3 || (partial && name.length < 10))) return
  return best.c.id
}
export function sourceConflicts(rows: Identity[]) {
  const sources = new Map<string, string>(),
    conflicts = new Set<string>()
  const key = (f: Identity) => label(f.title) + '@' + f.year
  for (const f of rows) {
    if (f.tmdb && f.year) {
      const idKey = key(f) + '@tmdb'
      if (sources.has(idKey) && sources.get(idKey) !== String(f.tmdb)) conflicts.add(key(f))
      sources.set(idKey, String(f.tmdb))
    }
    const url = filmUrl(f.uri) ?? f.uri
    if (!url || !f.year) continue
    // A short link and a long link are incomparable. Two different film slugs are evidence.
    const k = key(f) + '@' + url.split('/')[0]
    if (sources.has(k) && sources.get(k) !== url) conflicts.add(key(f))
    sources.set(k, url)
  }
  return (f: Identity) => conflicts.has(key(f))
}
