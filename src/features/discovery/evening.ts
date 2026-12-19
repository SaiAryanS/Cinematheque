import { diverse, pool as retrieve, presented, vary, seenRecently, type Query } from './pool'
import type { Catalogue, Film, Mode } from '../../types/films'
import { read, type Metadata } from '../personal/store'
import { discoveryDetails, museumIndex, rank, type Picked } from './engine'
import {
  expand,
  interests,
  curatorOptions,
  initial,
  profile,
  type Preferences,
} from './personalize'
import { catalogueId, connect, directors, journeys } from './relationships'
import { languages, type Concept } from './vocabulary'

const moods: Record<string, [Concept[], string[]]> = {
  Comforting: [['Hope', 'Friendship'], ['Family']],
  Romantic: [['Longing'], ['Romance']],
  Melancholic: [['Melancholy', 'Grief'], []],
  Reflective: [['Memory', 'Ordinary life', 'Identity'], []],
  Adventurous: [['Wonder'], ['Adventure']],
  Suspenseful: [[], ['Thriller', 'Mystery']],
  Lighthearted: [[], ['Comedy']],
  'Thought-provoking': [['Existentialism', 'Moral ambiguity'], ['Documentary']],
  'Surprise me': [[], []],
}
export const moodNames = Object.keys(moods)
export type Evening = {
  mood: string
  limit: number
  double: boolean
  balance: Preferences['settings']['balance']
  languages: string[]
  source: 'new' | 'saved' | 'museum'
  rewatches: boolean
}
export type Screening = Picked & { film: Film; role: string; reason: string }
export type Bill = { items: Screening[]; pairing?: string; note?: string }
export function session() {
  return {
    cache: new Map<number, Film>(),
    dismissed: new Set<number>(),
    sampled: new Set<number>(),
  }
}
const seeds = new Map([...museumIndex].map(([id, s]) => [catalogueId(id, 'fixture'), s]))
function archiveFilm(m: Metadata, meta: Catalogue): Film {
  const credit = (c: NonNullable<Metadata['directors']>[number]) => ({ ...c, role: c.role ?? null })
  return {
    id: m.id,
    title: m.title,
    year: m.year,
    original: m.original,
    language: m.language,
    runtime: m.runtime ?? null,
    synopsis: m.synopsis ?? null,
    poster: m.poster ? { path: m.poster } : null,
    backdrop: m.backdrop ? { path: m.backdrop } : null,
    genres: meta.genres.filter((g) => m.genres?.includes(g.name)),
    crew: (m.directors ?? []).map((c) => ({ ...credit(c), role: 'Director' })),
    cast: (m.actors ?? []).map(credit),
    countries: [],
    rating: null,
    votes: null,
    trailers: [],
    related: [],
  }
}
function contrast(a: Screening, b: Screening) {
  if (a.film.language && b.film.language && a.film.language !== b.film.language)
    return 'A change of language to ' + (languages[b.film.language] ?? b.film.language) + '.'
  if (a.film.year && b.film.year && Math.floor(a.film.year / 10) !== Math.floor(b.film.year / 10))
    return 'Step into another decade, the ' + Math.floor(b.film.year / 10) + '0s.'
  if (a.directors.length && b.directors.length && !b.directors.some((n) => a.directors.includes(n)))
    return 'A different directorial voice for the evening.'
  return ''
}
async function prepare(
  options: Evening,
  mode: Mode,
  meta: Catalogue,
  state: ReturnType<typeof session>,
  previous: Screening[],
  replace: number | undefined,
  signal: AbortSignal,
): Promise<Bill> {
  const { mood, limit, double, source, rewatches, balance } = options
  const [themes, genres] = moods[mood]!
  const surprise = mood === 'Surprise me'
  const rows = await read(mode).catch(() => null)
  signal.throwIfAborted()
  if (!rows && (source === 'saved' || !rewatches))
    return {
      items: [],
      note: 'The local archive is unavailable. Retry or include rewatches from the museum.',
    }
  const data = profile(rows ?? [], mode)
  const prefs = rows?.find((r) => r.kind === 'curator')
  const current = prefs?.kind === 'curator' ? prefs : initial
  const affinities = (candidates: typeof data) =>
    new Map(
      curatorOptions(candidates, {
        ...current,
        settings: { ...initial.settings, balance, rewatches },
      }).map((o) => [o.candidate.film.id, o]),
    )
  let personal = affinities(data)
  const blocked = new Set([
    ...current.dismissed,
    ...state.dismissed,
    ...previous.map((p) => p.film.id),
  ])
  const index = mode === 'live' ? museumIndex : seeds
  const allowed = (id: number) =>
    !blocked.has(id) &&
    !data.pending.has(id) &&
    (rewatches || !data.watched.has(id)) &&
    (source === 'saved'
      ? data.saved.has(id)
      : source === 'museum'
        ? index.has(id)
        : !data.saved.has(id))
  const accepts = (language: string | null) =>
    !options.languages.length || (!!language && options.languages.includes(language))
  const fits = (runtime: number | null) =>
    (!limit && !double) || (!!runtime && runtime > 0 && (!limit || runtime <= limit))
  const enriched = new Map<number, Metadata>()
  for (const row of rows ?? []) if (row.kind === 'meta' && row.enriched) enriched.set(row.id, row)
  // Pick a curatorial path for variety. Eligibility always takes precedence.
  const path = journeys[Math.floor(Math.random() * journeys.length)]!
  const route = new Set<number>(path[2].map((id) => catalogueId(id, mode)))
  const fixed = replace === undefined ? [] : previous.filter((_, i) => i !== replace)
  const partner = fixed[0] && index.get(fixed[0].film.id)
  const known = new Map<number, Film>()
  const pending: { id: number; priority: number }[] = []
  const pool = new Set<number>(
    source === 'saved' ? [...data.saved].filter((n): n is number => !!n) : [...index.keys()],
  )
  let partial = false
  let relatedFilms = new Map<number, number>()
  const external = new Map<number, number>()
  if (source === 'new' && mode === 'live') {
    const base: Query = {
      language: options.languages.length === 1 ? options.languages[0] : undefined,
      maximum: limit || undefined,
    }
    const queries: Query[] = []
    if (double && fixed[0]) queries.push({ movie: fixed[0].film.id })
    if (themes.length) queries.push(...vary(base, themes, balance))
    for (const name of genres) {
      const genre = meta.genres.find((g) => g.name === name)
      if (genre) queries.push({ ...base, genre: genre.id })
    }
    const preferences = interests(
      data,
      { ...current, settings: { ...current.settings, language: base.language ?? '', decade: '' } },
      meta,
      rows ?? [],
    )
    if (surprise) queries.push(...preferences.slice(0, 3))
    if (!queries.length || surprise || genres.length)
      queries.push(
        ...vary({ ...base, genre: meta.genres.find((g) => g.name === genres[0])?.id }, [], balance),
      )
    queries.push(...preferences)
    const result = await retrieve(queries, mode, signal)
    relatedFilms = result.related
    partial = result.partial
    for (const f of result.films)
      if (accepts(f.language) && !index.has(f.id) && allowed(f.id)) {
        external.set(f.id, external.size)
        pool.add(f.id)
      }
  }
  for (const id of pool) {
    if (!allowed(id)) continue
    const c = data.lookup.get(id)
    const m = enriched.get(id)
    const film = state.cache.get(id) ?? (m ? archiveFilm(m, meta) : undefined)
    if (film) {
      known.set(id, film)
      continue
    }
    if (c?.film.language && !accepts(c.film.language)) continue
    const seed = index.get(id)
    const hint =
      themes.some((t) => seed?.tags.includes(t)) || genres.some((g) => c?.genres.includes(g))
    const related =
      double &&
      partner &&
      seed &&
      (partner.tags.some((t) => seed.tags.includes(t)) ||
        partner.rooms.some((room) => seed.rooms.includes(room)))
    const reach = seed?.rooms.length ?? 0
    const priority =
      (external.has(id) ? 300 - external.get(id)! : 0) +
      (seenRecently(id) ? -70 : 0) +
      (related ? 65 : 0) +
      (balance === 'Familiar' ? reach * 4 : balance === 'Adventurous' && reach === 1 ? 6 : 0) +
      (surprise && route.has(id) ? 32 : 0) +
      (hint ? 100 : 0) +
      (personal.get(id)?.score ?? 0) +
      (c?.film.language && options.languages.length ? 20 : 0) +
      (!seed && source === 'new' && !surprise ? 25 : 0) +
      (state.sampled.has(id) ? -200 : 0) +
      Math.random() * 12
    pending.push({ id, priority })
  }
  const ordered = pending.sort((a, b) => b.priority - a.priority).map((p) => p.id)
  const batch = [
    ...new Set([
      ...ordered.filter((id) => external.has(id)).slice(0, 9),
      ...ordered.filter((id) => !external.has(id)).slice(0, 3),
      ...ordered,
    ]),
  ].slice(0, 12)
  const details = await discoveryDetails(batch, signal)
  partial ||= details.size < batch.length
  for (const id of batch) state.sampled.add(id)
  for (const [id, f] of details) {
    if (state.cache.size >= 48) state.cache.delete(state.cache.keys().next().value!)
    state.cache.set(id, f)
    known.set(id, f)
  }
  personal = affinities(expand(data, [...known.values()], relatedFilms))
  const choices: Screening[] = []
  for (const [id, film] of known) {
    if (!fits(film.runtime) || !accepts(film.language)) continue
    const seed = index.get(id)
    const intent = { span: 1, similar: false }
    const match = [
      ...themes.map((t) => rank(film, { ...intent, themes: [t] }, seed)),
      ...genres.map((genre) => rank(film, { ...intent, themes: [], genre }, seed)),
    ].sort((a, b) => (b?.score ?? 0) - (a?.score ?? 0))[0]
    if (!match && !surprise) continue

    const option = personal.get(id)
    const c = data.lookup.get(id)
    const fresh = c?.region && data.watched.size && !data.seen.has('gallery|' + c.region.name)
    const reason =
      option?.reasons['Because You Loved'] ??
      option?.reasons['From Familiar Worlds'] ??
      option?.reasons['Complete the Collection']
    const base =
      match?.why ??
      (route.has(id)
        ? 'Follow “' + path[0] + '” through this film.'
        : source === 'saved'
          ? 'A film you saved for later.'
          : seed
            ? seed.tags.length
              ? 'A museum selection exploring ' +
                seed.tags.slice(0, 2).join(' and ').toLowerCase() +
                '.'
              : 'From the museum’s curated selections.'
            : 'From the public film catalogue.')
    const why = [
      base,
      reason,
      fresh
        ? 'Explore the ' + c?.region?.name + ' gallery, unvisited in your matched history.'
        : '',
    ]
      .filter(Boolean)
      .join(' ')
    const score =
      (match?.score ?? 0) +
      (option?.score ?? 0) +
      (surprise && route.has(id) ? 0.5 : 0) +
      (fresh && balance === 'Adventurous' ? 2 : 0) +
      (balance === 'Familiar' && data.watched.has(id) ? 8 : 0) +
      Math.random() * 0.5
    choices.push({
      film,
      score,
      why,
      reason: why,
      role: 'The Main Feature',
      directors: match?.directors.length
        ? match.directors
        : directors(film, mode).map((d) => d.name),
      tags:
        match?.tags ?? (seed?.tags.length ? seed.tags : film.genres.map((g) => g.name)).slice(0, 3),
    })
  }
  choices.sort((a, b) => b.score - a.score)
  const ranked = diverse(
    choices.slice(0, 64),
    (c) => c.film,
    (c) => c.score,
    (id) => source === 'new' && index.has(id),
    32,
    balance,
    fixed.map((c) => c.film),
  )
  choices.splice(0, choices.length, ...ranked)
  const note = partial
    ? 'Some catalogue records were unavailable. Retry for a wider selection.'
    : undefined
  const unavailable = () => {
    if (source === 'saved' && !pool.size)
      return {
        items: [],
        note: 'No matched films on your watchlist yet. Save a film or choose another source.',
      }

    const constraints = [
      source === 'saved'
        ? 'your watchlist'
        : source === 'museum'
          ? 'the museum'
          : 'discovery outside your watchlist',
      !surprise && mood,
      limit && 'up to ' + limit + ' min',
      ...options.languages.map((l) => languages[l] ?? l),
      !rewatches && 'unwatched only',
    ]
      .filter(Boolean)
      .join(' · ')
    return {
      items: [],
      note:
        !known.size && partial
          ? 'Film details are unavailable. Please retry.'
          : 'No further match in this selection for ' +
            constraints +
            '. Try a different mood, source or time limit.',
    }
  }
  if (!choices.length) return unavailable()
  if (double) {
    const pool = choices.slice(0, 32)
    for (const a of fixed.length ? fixed : pool) {
      const pairs = pool
        .flatMap((b) => {
          if (a.film.id === b.film.id || !a.film.runtime || !b.film.runtime) return []
          const total = a.film.runtime + b.film.runtime
          if (limit && total > limit) return []
          const link = connect(a.film, b.film, mode)
          const evidence = link?.evidence.find(
            (e) => !['Cast', 'Genre', 'Era', 'Region'].includes(e.type),
          )
          return evidence ? [{ b, total, evidence, score: b.score + link!.score }] : []
        })
        .sort((x, y) => y.score - x.score)
      const pair = pairs[0]
      if (pair) {
        const [first, second] =
          replace === 0 && fixed.length ? ([pair.b, a] as const) : ([a, pair.b] as const)
        return {
          items: [
            { ...first, role: 'The Main Feature' },
            { ...second, role: 'Second Feature' },
          ],
          pairing: pair.total + ' minutes together · ' + pair.evidence.explanation,
          note,
        }
      }
    }
    if (fixed.length) return unavailable()
    return {
      items: [choices[0]!],
      note:
        'No connected pair with verified runtimes fit this selection. A single feature for tonight. ' +
        (note ?? ''),
    }
  }
  const items = replace === undefined ? [] : previous.slice()
  const roles = ['The Main Feature', 'An Alternative', 'The Wildcard']
  for (const i of replace === undefined ? [0, 1, 2] : [replace]) {
    const candidates = choices.filter((c) => !items.some((item) => item.film.id === c.film.id))
    const main = items[0]
    const distinct = candidates.filter((c) => main && contrast(main, c))
    const next =
      i === 2 && main
        ? (distinct.find(
            (c) =>
              (!index.has(c.film.id) || source !== 'new') &&
              !data.watched.has(c.film.id) &&
              !c.directors.some((d) => data.seen.has('director|' + d)),
          ) ?? distinct[0])
        : i === 0 && items[2]
          ? candidates.find((c) => contrast(c, items[2]!))
          : candidates[0]
    if (!next) break
    items[i] = { ...next, role: roles[i]! }
  }
  if (replace !== undefined && items[replace] === previous[replace]) return unavailable()
  if (items[2])
    items[2] = { ...items[2], why: contrast(items[0]!, items[2]) + ' ' + items[2].reason }
  return {
    items,
    note:
      note ??
      (items.length < 3
        ? 'Only these films fit the available selection. Broaden your preferences for more choices.'
        : undefined),
  }
}

export async function evening(...args: Parameters<typeof prepare>) {
  const bill = await prepare(...args)
  args[6].throwIfAborted()
  if (args[1] === 'live') presented(bill.items.map((c) => c.film.id))
  return bill
}
