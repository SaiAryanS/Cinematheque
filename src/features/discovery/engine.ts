import { get } from '../../data/films'
import type { Catalogue, Film, Summary, Mode, Results } from '../../types/films'
import { films, galleries } from '../atlas/content'
import { eras } from '../timeline/content'
import exhibitions from '../museum/exhibitions/films.json'
import directors from '../directors/registry.json'
import { diverse, pool, presented, vary, type Query } from './pool'
import {
  leads,
  concepts,
  countries,
  genreHints,
  genreWords,
  languages,
  type Concept,
} from './vocabulary'

export interface Filters {
  source: string
  mood: string
  genre: string
  language: string
  period: string
  runtime: string
}
export const empty: Filters = {
  source: '',
  mood: '',
  genre: '',
  language: '',
  period: '',
  runtime: '',
}
interface Seed {
  id: number
  title: string
  year: number | null
  names: string[]
  rooms: string[]
  tags: Concept[]
}
const index = new Map<number, Seed>()
export const museumIndex: ReadonlyMap<number, Seed> = index
export const records: Partial<Record<number, (typeof films)[keyof typeof films]>> = films
const keys = Object.keys(concepts) as Concept[]
function add(f: Pick<Summary, 'id' | 'title' | 'year'>, room: string, name?: string) {
  const record = records[f.id]
  const seed: Seed = index.get(f.id) ?? {
    id: f.id,
    title: f.title,
    year: f.year,
    names: record?.directors?.map((d) => d.name) ?? [],
    rooms: [],
    tags: keys.filter((k) => concepts[k][1].includes(f.id)),
  }
  seed.rooms.push(room)
  if (name && !seed.names.includes(name)) seed.names.push(name)
  index.set(f.id, seed)
}
for (const [slug, g] of Object.entries(galleries)) for (const [id] of g.works) add(films[id], slug)
for (const era of eras) for (const [id] of era.works) add(films[id], era.id)
for (const [slug, group] of Object.entries(exhibitions))
  for (const film of Object.values(group)) add(film, slug)
for (const director of directors)
  for (const film of director.films) add(film, director.slug, director.name)
const seeds = [...index.values()]
const norm = (s: string) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
const contains = (q: string, terms: string) =>
  terms.split('|').some((t) => !!norm(t) && (' ' + q + ' ').includes(' ' + norm(t) + ' '))
const terms = (k: Concept) => k + '|' + concepts[k][0]
type TextEvidence = Pick<Film, 'keywords'> & Partial<Pick<Film, 'synopsis'>>
const evidenceCache = new WeakMap<
  TextEvidence,
  Map<Concept, { keyword?: string; overview?: string }>
>()
export function evidenceFor(film: TextEvidence, theme: Concept) {
  const cache =
    evidenceCache.get(film) ?? new Map<Concept, { keyword?: string; overview?: string }>()
  const previous = cache.get(theme)
  if (previous) return previous
  const words = terms(theme) + '|' + leads[theme].join('|')
  const keyword = film.keywords?.find((k) => contains(norm(k), words))
  const overview = words.split('|').find((t) => contains(norm(film.synopsis ?? ''), t))
  cache.set(theme, { keyword, overview })
  evidenceCache.set(film, cache)
  return { keyword, overview }
}
export interface Intent {
  source?: string
  themes: Concept[]
  genre?: string
  language?: string
  country?: string
  period?: number
  span: number
  max?: number
  min?: number
  director?: string
  reference?: Seed
  similar: boolean
  title?: string
}
export function interpret(text: string, f: Filters): Intent {
  let q = norm(text)
  const reference = seeds
    .filter((s) =>
      [s.title, records[s.id]?.original].some(
        (t) =>
          t &&
          (norm(t) === q ||
            ((norm(t).length >= 4 || contains(q, 'like|similar to')) && contains(q, t))),
      ),
    )
    .sort((a, b) => b.title.length - a.title.length)[0]
  const similar = !!reference && contains(q, 'like|similar to|reminds me of')
  if (reference) {
    const matched = [reference.title, records[reference.id]?.original].find(
      (t) => t && contains(q, t),
    )
    if (matched) q = q.replace(norm(matched), '').trim()
  }
  const director = seeds
    .flatMap((s) => s.names)
    .sort((a, b) => b.length - a.length)
    .find((n) => contains(q, n))
  const themes = keys.filter((k) => contains(q, terms(k)))
  if (!themes.length) themes.push(...keys.filter((k) => contains(q, leads[k].join('|'))))
  if (f.mood && keys.includes(f.mood as Concept)) {
    const mood = f.mood as Concept
    if (!themes.includes(mood)) themes.push(mood)
  }
  const promptGenre = Object.keys(genreWords).find((k) => contains(q, genreWords[k]!))
  const promptLanguage = Object.keys(languages).find(
    (k) =>
      contains(q, languages[k]!) &&
      (!ambiguousLanguage(k) || contains(q, languages[k] + ' language')),
  )
  const country = Object.keys(countries).find(
    (k) =>
      contains(q, countries[k]!) && !contains(q, countries[k]!.split('|').at(-1) + ' language'),
  )
  const date = /\b((?:18|19|20)\d\d)(s)?\b/.exec(q)
  const period = f.period ? Number(f.period) : date ? Number(date[1]) : undefined
  const runtime =
    /\b(under|less than|shorter than|over|longer than|more than|within) (one|two|three|\d+) (hours?|hrs?|minutes?|mins?)\b/.exec(
      q,
    )
  const numbers: Record<string, number> = { one: 1, two: 2, three: 3 }
  const n = runtime
    ? (numbers[runtime[2]!] ?? Number(runtime[2])) * (runtime[3]!.startsWith('h') ? 60 : 1)
    : undefined
  const longer = runtime && ['over', 'longer than', 'more than'].includes(runtime[1]!)
  const max = f.runtime ? Number(f.runtime) : !longer ? n : undefined
  const min = !f.runtime && longer ? n : undefined
  // Refining a title lookup must keep the title constraint.
  const title =
    !reference &&
    !director &&
    !keys.some((k) => contains(q, terms(k) + '|' + leads[k].join('|'))) &&
    !promptGenre &&
    !promptLanguage &&
    !country &&
    !date &&
    !runtime
      ? text.trim() || undefined
      : undefined
  return {
    source: f.source,
    themes,
    genre: f.genre || promptGenre,
    language: f.language || promptLanguage,
    country,
    period,
    span: f.period || date?.[2] ? 10 : 1,
    max,
    min,
    reference,
    similar,
    director,
    title,
  }
}
function ambiguousLanguage(code: string) {
  return ['ja', 'ko', 'de', 'fr', 'it'].includes(code)
}
function periodMatches(year: number | null, i: Intent) {
  return !i.period || (!!year && year >= i.period && year < i.period + i.span)
}
const region: Record<string, string> = {
  IN: 'india',
  JP: 'japan',
  KR: 'south-korea',
  HK: 'hong-kong',
  CN: 'mainland-china-and-taiwan',
  TW: 'mainland-china-and-taiwan',
  FR: 'france',
  IT: 'italy',
  GB: 'united-kingdom',
  US: 'united-states',
  DE: 'germany',
  IR: 'iran',
  MX: 'latin-america',
  BR: 'latin-america',
  AR: 'latin-america',
}
function shared(s: Seed, r: Seed) {
  return s.tags.filter((t) => r.tags.includes(t))
}
function shortlist(i: Intent) {
  return seeds
    .filter(
      (s) =>
        periodMatches(s.year, i) &&
        (!i.language || !records[s.id]?.language || records[s.id]?.language === i.language) &&
        (!i.director || s.names.includes(i.director)) &&
        (!i.reference || (i.similar ? s.id !== i.reference.id : s.id === i.reference.id)),
    )
    .map((s) => {
      let score = i.themes.reduce((sum, k) => sum + (s.tags.includes(k) ? 8 : 0), 0)
      // Regional membership only prioritizes requests. Production credits decide the match.
      if (i.country && region[i.country] && s.rooms.includes(region[i.country]!)) score += 7
      if (i.country === 'IN' && ['hi', 'te', 'ta', 'bn'].includes(records[s.id]?.language ?? ''))
        score += 3
      if (i.country === 'IN' && [191714, 441717, 455470, 205017, 192558, 251626].includes(s.id))
        score += 7
      if (i.language && records[s.id]?.language === i.language) score += 6
      if (i.genre && genreHints[i.genre]?.includes(s.id)) score += 7
      if (i.reference && i.similar)
        score +=
          shared(s, i.reference).length * 6 +
          (s.names.some((n) => i.reference!.names.includes(n)) ? 5 : 0) +
          (s.rooms.some((r) => i.reference!.rooms.includes(r)) ? 2 : 0)
      return { s, score }
    })
    .sort((a, b) => b.score - a.score)
}
export type Picked = {
  film: Summary & Pick<Film, 'backdrop'>
  directors: string[]
  tags: string[]
  why: string
  score: number
}
export function rank(film: Film, i: Intent, s?: Seed, anchor?: Film): Picked | undefined {
  const directors = film.crew.filter((c) => c.role === 'Director').map((c) => c.name)
  if (!directors.length) directors.push(...(s?.names ?? []))
  const reasons: string[] = []
  let score = 0
  if (!periodMatches(film.year, i)) return
  if (i.period) {
    reasons.push(String(film.year))
    score += 2
  }
  if (i.max || i.min) {
    if (!film.runtime || (i.max && film.runtime >= i.max) || (i.min && film.runtime <= i.min))
      return
    reasons.push(film.runtime + ' minutes')
    score += 2
  }
  if (i.language) {
    if (film.language !== i.language) return
    reasons.push(languages[i.language] ?? i.language)
    score += 4
  }
  if (i.country) {
    const country = film.countries.find((c) => c.code === i.country)
    if (!country) return
    reasons.push('Produced in ' + country.name)
    score += 4
  }
  if (i.genre) {
    if (!film.genres.some((g) => g.name === i.genre)) return
    reasons.push(i.genre)
    score += 5
  }
  if (i.director) {
    if (!directors.includes(i.director)) return
    reasons.push('Directed by ' + i.director)
    score += 7
  }
  if (i.title || (i.reference && !i.similar)) {
    if (
      i.title &&
      ![film.title, film.original, ...(film.alternateTitles ?? [])].some(
        (t) => t && norm(t) === norm(i.title!),
      )
    )
      return
    reasons.push('Title match')
    score += 10
  }
  if (i.reference && i.similar) {
    if (s?.id === i.reference.id || film.id === anchor?.id) return
    const common = i.reference.tags.filter(
      (t) => s?.tags.includes(t) || evidenceFor(film, t).keyword || evidenceFor(film, t).overview,
    )
    const same = directors.find(
      (n) =>
        i.reference!.names.includes(n) ||
        anchor?.crew.some((c) => c.role === 'Director' && c.name === n),
    )
    const keyword = anchor?.keywords?.find((k) => film.keywords?.includes(k))
    const actor = anchor?.cast.find((c) => c.id && film.cast.some((a) => a.id === c.id))
    if (keyword) {
      reasons.push('Shared keyword · ' + keyword)
      score += 5
    }
    if (actor) {
      reasons.push('Both feature ' + actor.name)
      score += 5
    }
    if (!same && !common.length && !actor && !keyword) return
    if (common.length)
      reasons.push('Shares ' + common.join(' and ').toLowerCase() + ' with ' + i.reference.title)
    if (same) reasons.push('Also directed by ' + same)
    score += Math.min(common.length, 3) * 5 + (same ? 6 : 0)
  }
  for (const theme of i.themes) {
    const { keyword, overview } = evidenceFor(film, theme)
    const curated = s?.tags.includes(theme)
    if (!curated && !keyword && !overview) return
    if (curated) {
      reasons.push('Curatorial theme · ' + theme)
    } else
      reasons.push(keyword ? 'TMDB keyword · ' + keyword : 'Synopsis mentions “' + overview + '”')
    score += keyword || curated ? 6 : 4
  }
  if (!score && i.source) {
    reasons.push(
      i.source === 'museum'
        ? 'In the museum collections.'
        : i.source === 'saved'
          ? 'From your watchlist.'
          : 'Beyond the museum collections.',
    )
    score = 1
  }
  if (!score) return
  return {
    film,
    directors,
    tags: s?.tags.length ? s.tags.slice(0, 3) : film.genres.slice(0, 3).map((g) => g.name),
    why: reasons.join(' · '),
    score,
  }
}
export async function discoveryDetails(ids: number[], signal: AbortSignal) {
  const queue = [...new Set(ids)].slice(0, 12)
  const films = new Map<number, Film>()
  async function worker() {
    while (queue.length) {
      signal.throwIfAborted()
      const id = queue.shift()!
      try {
        const film = await get<Film>('films/' + id, signal)
        if (film.id === id) films.set(id, film)
      } catch {
        signal.throwIfAborted()
      }
    }
  }
  await Promise.all([worker(), worker()])
  signal.throwIfAborted()
  return films
}

export async function discover(
  i: Intent,
  meta: Catalogue,
  mode: Mode,
  signal: AbortSignal,
  saved: number[] = [],
) {
  // Resolve an unfamiliar comparison title before asking for its neighbours.
  const comparison =
    !i.reference && /^(?:(?:films|movies) )?(?:like|similar to) (.+)$/i.exec(i.title ?? '')?.[1]
  if (comparison && mode === 'live') {
    const page = await get<Results>('films?query=' + encodeURIComponent(comparison), signal)
    const reference = page.films.find((f) =>
      [f.title, f.original].some((t) => t && norm(t) === norm(comparison)),
    )
    if (!reference) return { items: [], partial: false, mode }
    i = {
      ...i,
      title: undefined,
      similar: true,
      reference: index.get(reference.id) ?? {
        id: reference.id,
        title: reference.title,
        year: reference.year,
        names: [],
        tags: [],
        rooms: [],
      },
    }
  }
  const local = new Map(
    seeds.map((s) => [mode === 'fixture' ? (records[s.id]?.fixtureId ?? s.id) : s.id, s]),
  )
  const allowed = (id: number) =>
    i.source === 'museum'
      ? local.has(id)
      : i.source === 'outside'
        ? !local.has(id)
        : i.source === 'saved'
          ? saved.includes(id)
          : true
  const curated = shortlist(i)
    .map(({ s }) => (mode === 'fixture' ? (records[s.id]?.fixtureId ?? s.id) : s.id))
    .filter(allowed)
  let partial = false
  let ids: number[] = []
  let anchor: Film | undefined
  const open = mode === 'live' && i.source !== 'museum'
  if (i.title) {
    try {
      const params = new URLSearchParams({ query: i.title.slice(0, 100) })
      if (i.period && i.span === 1) params.set('year', String(i.period))
      const page = await get<Results>('films?' + params, signal)
      ids = page.films.map((f) => f.id).filter(allowed)
    } catch {
      signal.throwIfAborted()
      partial = true
    }
  } else if (mode === 'fixture' && !i.reference && !i.director && !i.themes.length && !i.country) {
    const params = new URLSearchParams()
    const genre = meta.genres.find((g) => g.name === i.genre)
    if (genre) params.set('genre', String(genre.id))
    if (i.language) params.set('language', i.language)
    if (i.period && i.span === 1) params.set('year', String(i.period))
    if (params.size) {
      const result = await get<Results>('films?' + params, signal)
      ids = result.films.map((f) => f.id).filter(allowed)
    }
  } else if (open && (!i.reference || i.similar)) {
    const base: Query = {
      genre: meta.genres.find((g) => g.name === i.genre)?.id,
      language: i.language,
      country: i.country,
      start: i.period,
      end: i.period ? i.period + i.span - 1 : undefined,
      maximum: i.max ? i.max - 1 : undefined,
      minimum: i.min ? i.min + 1 : undefined,
    }
    const queries: Query[] = []
    if (i.reference && i.similar) {
      const movie = i.reference.id
      queries.push({ movie }, { movie, feed: 'similar' })
      anchor = (await discoveryDetails([movie], signal)).get(movie)
    }
    if (i.director) {
      const id =
        directors.find((d) => d.name === i.director)?.id ??
        Object.values(records)
          .flatMap((r) => r?.directors ?? [])
          .find((d) => d.name === i.director)?.id
      if (id) queries.push({ ...base, crew: id })
    }
    if (!queries.length || i.themes.length) queries.push(...vary(base, i.themes))
    if (i.themes.length) queries.push(base)
    const result = await pool(queries, mode, signal)
    partial = result.partial
    ids = result.films
      .filter(
        (f) =>
          allowed(f.id) &&
          !local.has(f.id) &&
          periodMatches(f.year, i) &&
          (!i.language || f.language === i.language),
      )
      .map((f) => f.id)
  }
  const extras =
    i.source === 'saved' && (!i.reference || i.similar) ? saved.filter((id) => !local.has(id)) : []
  const batch = [
    ...new Set([
      ...ids.slice(0, 9),
      ...curated.slice(0, 3),
      ...extras,
      ...curated,
      ...ids.slice(9),
    ]),
  ].slice(0, 12)
  const details = await discoveryDetails(batch, signal)
  partial ||= details.size < batch.length
  if (!details.size && partial) throw Error('Film details are unavailable. Please retry.')
  const found: Picked[] = []
  for (const [id, film] of details) {
    const match = rank(film, i, local.get(id), anchor)
    if (match) found.push(match)
  }
  const items = diverse(
    found,
    (p) => details.get(p.film.id)!,
    (p) => p.score,
    (id) => local.has(id),
    6,
  )
  if (mode === 'live') presented(items.map((p) => p.film.id))
  return { partial, items, mode }
}
