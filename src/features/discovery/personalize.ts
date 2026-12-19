import registry from '../directors/registry.json'
import type { Film, Catalogue, Mode } from '../../types/films'
import { analyse } from '../personal/analysis'
import { journey } from '../personal/journey'
import { curatorDefaults, type Row } from '../personal/store'
import { galleries } from '../atlas/content'
import { regions } from '../atlas/regions'
import { evidenceFor, museumIndex, records, type Picked } from './engine'
import { type Query, seenRecently } from './pool'
import { concepts, leads, type Concept, genreHints, languages } from './vocabulary'

export type Preferences = Extract<Row, { kind: 'curator' }>
export const initial: Preferences = {
  kind: 'curator',
  key: 'curator:programme',
  updated: 0,
  settings: curatorDefaults,
  dismissed: [],
  similar: [],
}
export const sections = [
  'Because You Loved',
  'From Familiar Worlds',
  'Beyond Your Comfort Zone',
  'Complete the Collection',
  'Rediscover Your Watchlist',
  'Hidden Connections',
] as const
type Section = (typeof sections)[number]
const decade = (year: number | null) => (year ? Math.floor(year / 10) * 10 + 's' : '')
const image = (path?: string | null) => (path ? { path } : null)
const places = new Map<number, { name: string; movement: string }>()
for (const r of regions) {
  const g = galleries[r.slug]
  for (const [id] of g.works) places.set(id, { name: r.name, movement: g.movement })
}
// The index is local. Fixture IDs have their own namespace, including the Star Wars alias.
export function profile(rows: Row[], mode: Mode) {
  const films = rows.filter((r) => r.kind === 'film')
  const meta = new Map(rows.filter((r) => r.kind === 'meta').map((m) => [m.id, m]))
  const dna = analyse(
    films,
    rows.filter((r) => r.kind === 'diary'),
    meta,
  )
  const passport = journey(dna.watched, meta, mode)
  const watched = new Set(dna.watched.map((f) => f.tmdb))
  const diaryKeys = new Set(dna.entries.map((e) => e.film))
  for (const f of films) if (f.tmdb && diaryKeys.has(f.key)) watched.add(f.tmdb)
  const saved = new Set(films.filter((f) => f.saved).map((f) => f.tmdb))
  const pending = new Set<number>()
  const progress = new Map<number, string>()
  for (const room of [
    ...passport.shows,
    ...passport.directors,
    ...passport.history,
    ...passport.places,
  ]) {
    for (const work of room.remaining) {
      if (work.pending) pending.add(work.id)
      if (room.count && !work.pending)
        progress.set(work.id, room.name + ' · ' + room.count + ' of ' + room.total + ' watched')
    }
  }
  const catalogue = new Map<number, { title: string; year: number | null; source?: number }>()
  for (const [source, seed] of museumIndex) {
    const id = mode === 'fixture' ? (records[source]?.fixtureId ?? source) : source
    catalogue.set(id, { title: seed.title, year: seed.year, source })
  }
  for (const f of films)
    if (f.tmdb && !catalogue.has(f.tmdb)) catalogue.set(f.tmdb, { title: f.title, year: f.year })
  const candidates = Array.from(catalogue, ([id, { title, year, source }]) => {
    const m = meta.get(id),
      seed = source ? museumIndex.get(source) : undefined,
      record = source ? records[source] : undefined
    const language = m?.language ?? record?.language ?? null
    const genres = m?.genres?.length
      ? m.genres
      : Object.keys(genreHints).filter((g) => source && genreHints[g]!.includes(source))
    const directors = m?.directors?.length ? m.directors.map((d) => d.name) : (seed?.names ?? [])
    const region = source ? places.get(source) : undefined
    const period = decade(m?.year ?? year)
    const traits = [
      ...directors.map((d) => 'director|' + d),
      ...(seed?.tags ?? []).map((t) => 'theme|' + t),
      ...genres.map((g) => 'genre|' + g),
      ...(m?.countries ?? []).map((c) => 'country|' + c),
      ...(region ? ['gallery|' + region.name] : []),
      ...(language ? ['language|' + (languages[language] ?? language)] : []),
      ...(period ? ['decade|' + period] : []),
    ]
    const film = {
      id,
      title: m?.title ?? title,
      year: m?.year ?? year,
      original: m?.original ?? record?.original ?? null,
      language,
      poster: image(m?.poster ?? record?.poster),
      backdrop: image(m?.backdrop ?? record?.backdrop),
    }
    return {
      film,
      directors,
      genres,
      traits,
      region,
      period,
      tags: seed?.tags.length ? seed.tags.slice(0, 3) : genres.slice(0, 3),
    }
  })
  const lookup = new Map(candidates.map((c) => [c.film.id, c]))
  const seen = new Map<string, number>()
  const positives = new Map<string, { weight: number; title: string; id: number }[]>()
  const anchors = new Set(dna.affinities.flatMap((a) => a.examples.map((f) => f.tmdb)))
  const likedIds = new Set<number>()
  const latest = new Map<string, number>()
  for (const e of dna.entries) if (e.rating) latest.set(e.film, e.rating)
  const evidenceFilms = new Map(dna.watched.filter((f) => f.tmdb).map((f) => [f.tmdb, f]))
  for (const f of films)
    if (
      f.tmdb &&
      !evidenceFilms.has(f.tmdb) &&
      (f.liked || diaryKeys.has(f.key) || (f.rating ?? 0) >= 4)
    )
      evidenceFilms.set(f.tmdb, f)
  for (const f of evidenceFilms.values()) {
    if (!f.tmdb || pending.has(f.tmdb)) continue
    const c = lookup.get(f.tmdb)
    if (!c) continue
    const rating = f.rating ?? latest.get(f.key) ?? 0
    if (f.liked || rating >= 4) likedIds.add(f.tmdb)
    for (const trait of c.traits) {
      if (watched.has(f.tmdb)) seen.set(trait, (seen.get(trait) ?? 0) + 1)
      if (!f.liked && rating < 4) continue
      const hits = positives.get(trait) ?? []
      hits.push({
        id: f.tmdb,
        title: f.title,
        weight: (f.liked ? 4 : 0) + (rating >= 4 ? rating : 0) + (anchors.has(f.tmdb) ? 1 : 0),
      })
      positives.set(trait, hits)
    }
  }
  for (const hits of positives.values()) hits.sort((a, b) => b.weight - a.weight)
  const favourites = [...positives.entries()]
    .filter(([k]) => !k.startsWith('decade|'))
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 3)
    .map(([k]) => k.split('|')[1])
  return {
    name: rows.find((r) => r.kind === 'profile')?.name,
    films: films.length,
    dna,
    watched,
    saved,
    progress,
    pending,
    candidates,
    lookup,
    seen,
    positives,
    favourites,
    likedIds,
    related: new Map<number, number>(),
    affinity: dna.affinities[0]?.name,
    coverage: dna.ranked('Genres').length,
    unresolved: passport.unresolved,
  }
}
type Profile = ReturnType<typeof profile>
type Choice = Profile['candidates'][number]
type Option = { candidate: Choice; score: number; reasons: Partial<Record<Section, string>> }
const weights: Record<string, number> = {
  director: 6,
  theme: 5,
  genre: 4,
  gallery: 3,
  country: 3,
  language: 2,
  decade: 1,
}
export function curatorOptions(p: Profile, prefs: Preferences) {
  const { settings: s } = prefs
  const rejected = new Set(prefs.dismissed)
  const boosts = new Map<string, number[]>()
  for (const id of prefs.similar)
    for (const t of p.lookup.get(id)?.traits ?? []) {
      const existing = boosts.get(t) ?? []
      existing.push(id)
      boosts.set(t, existing)
    }
  const options: Option[] = []
  for (const c of p.candidates) {
    const { id, language } = c.film
    const watched = p.watched.has(id)
    if (
      rejected.has(id) ||
      p.pending.has(id) ||
      (watched && !s.rewatches) ||
      (s.language && s.language !== language) ||
      (s.decade && s.decade !== c.period)
    )
      continue
    const matches = c.traits
      .flatMap((trait) => {
        const [kind, value] = trait.split('|') as [string, string]
        const evidence = p.positives.get(trait) ?? []
        const anchor = evidence.find((e) => e.id !== id)
        const boosted = boosts.get(trait)?.some((source) => source !== id)
        if (!anchor && !boosted) return []
        const score =
          (weights[kind] ?? 1) +
          (anchor ? anchor.weight + Math.min(3, evidence.length) : 0) +
          (boosted ? 9 : 0)
        return [{ kind, value, anchor, score, trait }]
      })
      .sort((a, b) => b.score - a.score)
    const strongest = matches[0]
    const specific = matches.find(
      (m) => m.anchor && ['director', 'theme', 'genre'].includes(m.kind),
    )
    const familiar = matches.find((m) => m.kind !== 'decade')
    const unexplored = c.traits.find(
      (t) => (t.startsWith('gallery|') || t.startsWith('country|')) && !p.seen.has(t),
    )
    if (!s.explore && unexplored && p.seen.size && !watched) continue
    const fresh =
      unexplored ??
      c.traits.find((t) => (t.startsWith('genre|') || t.startsWith('decade|')) && !p.seen.has(t))
    const newGround =
      fresh?.startsWith('gallery|') && c.region
        ? 'the ' + c.region.name + ' gallery, which explores ' + c.region.movement
        : fresh?.split('|')[1]
    const saved = p.saved.has(id)
    const completion = p.progress.get(id)
    const reasons: Option['reasons'] = {}
    const link = (m: (typeof matches)[number]) =>
      m.anchor
        ? m.value +
          ' · shared ' +
          m.kind +
          ' with ' +
          m.anchor.title +
          ', which you liked or rated highly.'
        : m.value + ' · a ' + m.kind + ' from your “more like this” choices.'
    const anchorId = p.related.get(id)
    const anchor = anchorId && p.likedIds.has(anchorId) ? p.lookup.get(anchorId) : undefined
    if (anchor)
      reasons['Because You Loved'] =
        'TMDB lists this alongside ' + anchor.film.title + ', a film you liked or rated highly.'
    if (specific) reasons['Because You Loved'] = link(specific)
    if (familiar && !watched) reasons['From Familiar Worlds'] = link(familiar)
    if (familiar && s.explore && newGround && p.seen.size && !watched)
      reasons['Beyond Your Comfort Zone'] =
        link(familiar) + ' Explore ' + newGround + ', a gap in your matched records.'
    if (completion && !watched)
      reasons['Complete the Collection'] = completion + '. This film is still on your Passport.'
    if (saved && familiar)
      reasons['Rediscover Your Watchlist'] = 'Saved for later. ' + link(familiar)
    else if (saved && completion)
      reasons['Rediscover Your Watchlist'] = 'On your watchlist and part of ' + completion + '.'
    const other = matches.find(
      (m) => m.kind !== strongest?.kind && m.value !== strongest?.value && m.kind !== 'decade',
    )
    if (strongest && strongest.kind !== 'decade' && other)
      reasons['Hidden Connections'] =
        link(strongest) + ' Another shared ' + other.kind + ' · ' + other.value + '.'
    if (!Object.keys(reasons).length) continue
    const novelty = s.explore && newGround && p.seen.size && !watched ? 1 : 0
    const score =
      matches.slice(0, 4).reduce((n, m) => n + m.score, 0) +
      (s.balance === 'Familiar'
        ? matches.length * 3
        : s.balance === 'Adventurous'
          ? novelty * 24
          : novelty * 7) +
      (saved && s.prioritize ? 25 : 0) +
      (anchor ? 8 : 0) +
      (completion ? 4 : 0)
    options.push({ candidate: c, reasons, score })
  }
  return options
}

export function programme(p: Profile, prefs: Preferences) {
  const options = curatorOptions(p, prefs)
  // Select one per supported path before filling pairs. Penalize repeated directors and genres.
  const used = new Set<number>(),
    names = new Set<string>(),
    genres = new Set<string>()
  const groups = new Map<Section, Picked[]>()
  const order = [...sections].sort(
    (a, b) =>
      options.filter((o) => o.reasons[a]).length - options.filter((o) => o.reasons[b]).length,
  )
  for (let pass = 0; pass < 2; pass++)
    for (const section of order) {
      const general =
        section !== 'Complete the Collection' && section !== 'Rediscover Your Watchlist'
      const penalty = (c: Choice) =>
        (general && museumIndex.has(c.film.id) ? 6 : 0) +
        (general && seenRecently(c.film.id) ? 5 : 0) +
        (c.directors.some((n) => names.has(n)) ? 24 : 0) +
        (c.genres.some((g) => genres.has(g)) ? 9 : 0)
      const previous = groups.get(section)?.[0]
      const eligible = options.filter(
        (o) =>
          o.reasons[section] &&
          !used.has(o.candidate.film.id) &&
          !previous?.directors.some((name) => o.candidate.directors.includes(name)),
      )
      const best = eligible.sort(
        (a, b) => b.score - penalty(b.candidate) - (a.score - penalty(a.candidate)),
      )[0]
      if (!best) continue
      const c = best.candidate
      used.add(c.film.id)
      c.directors.forEach((n) => names.add(n))
      c.genres.forEach((g) => genres.add(g))
      const items = groups.get(section) ?? []
      items.push({
        film: c.film,
        directors: c.directors,
        tags: c.tags,
        score: best.score,
        why: best.reasons[section]!,
      })
      groups.set(section, items)
    }
  return [...groups].sort((a, b) => b[1][0]!.score - a[1][0]!.score)
}

// Ephemeral catalogue candidates use the same trait names as local archive records.
export function expand(p: Profile, films: Film[], related = p.related) {
  const lookup = new Map(p.lookup)
  for (const film of films) {
    if (lookup.has(film.id)) continue
    const directors = film.crew.filter((c) => c.role === 'Director').map((c) => c.name)
    const genres = film.genres.map((g) => g.name)
    const tags = (Object.keys(concepts) as Concept[]).filter((t) => {
      const e = evidenceFor(film, t)
      return e.keyword || e.overview
    })
    const period = decade(film.year)
    const traits = [
      ...directors.map((n) => 'director|' + n),
      ...genres.map((g) => 'genre|' + g),
      ...tags.map((t) => 'theme|' + t),
      ...film.countries.map((c) => 'country|' + c.name),
      ...(film.language ? ['language|' + (languages[film.language] ?? film.language)] : []),
      ...(period ? ['decade|' + period] : []),
    ]
    lookup.set(film.id, {
      film,
      genres,
      directors,
      traits,
      period,
      region: undefined,
      tags: (tags.length ? tags : genres).slice(0, 3),
    })
  }
  return { ...p, related, lookup, candidates: [...lookup.values()] }
}

export function interests(p: Profile, prefs: Preferences, meta: Catalogue, rows: Row[]) {
  const ranked = [...p.positives.entries()].sort(
    (a, b) => b[1].length - a[1].length || b[1][0]!.weight - a[1][0]!.weight,
  )
  const value = (key: string) => ranked.find(([k]) => k.startsWith(key + '|'))?.[0].split('|')[1]
  const anchors = [
    ...new Set([
      ...prefs.similar.slice().reverse(),
      ...ranked.flatMap(([, hits]) => hits.map((h) => h.id)),
      ...p.likedIds,
    ]),
  ]
  if (!anchors.length) return []
  const director = value('director')
  const person = rows
    .flatMap((r) => (r.kind === 'meta' ? (r.directors ?? []) : []))
    .find((d) => d.name === director && d.id)
  const directorId =
    person?.id ??
    registry.find((d) => d.name === director)?.id ??
    Object.values(records)
      .flatMap((r) => r?.directors ?? [])
      .find((d) => d.name === director)?.id
  const language =
    prefs.settings.language ||
    Object.keys(languages).find((l) => languages[l] === value('language'))
  const genre = meta.genres.find((g) => g.name === value('genre'))?.id
  const start = parseInt(prefs.settings.decade) || undefined
  const base = { language, start, end: start ? start + 9 : undefined }
  const queries: Query[] = []
  const movie = anchors[0]!
  queries.push({ movie }, { movie, feed: 'similar' })
  if (directorId) queries.push({ director: directorId })
  const theme = value('theme') as Concept | undefined
  if (theme) queries.push({ keyword: leads[theme][0] })
  if (genre) queries.push({ ...base, genre })
  if (language) queries.push(base)
  if (anchors[1]) queries.push({ movie: anchors[1] })
  return queries
}
