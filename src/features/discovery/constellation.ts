import { get } from '../../data/films'
import type { Catalogue, Film, Mode, Profile, Summary } from '../../types/films'
import { regions, regionPath } from '../atlas/regions'
import { eras, movements } from '../timeline/content'
import { exhibitions } from '../museum/content'
import registry from '../directors/registry.json'
import { preference } from '../personal/identity'
import type { profile } from './personalize'
import { discover, discoveryDetails, empty, evidenceFor, interpret, museumIndex } from './engine'
import {
  catalogueId,
  directedBy,
  directors,
  explore,
  museumFilm,
  source,
  startingFilms,
  type Evidence,
} from './relationships'
import { concepts, type Concept } from './vocabulary'
import { pool } from './pool'

export const modes = [
  'Film Universe',
  'Director Universe',
  'Thematic Constellations',
  'My Cinematic Universe',
  'Museum Universe',
] as const
export type Sky = (typeof modes)[number]
export type Personal = ReturnType<typeof profile>
export type Point = {
  kind:
    | 'Film'
    | 'Director'
    | 'Actor'
    | 'Theme'
    | 'Movement'
    | 'Region'
    | 'Country'
    | 'Exhibition'
    | 'Era'
    | 'Museum'
    | 'Archive'
    | 'Interest'
  id: string
  name: string
}
export type Proof = Omit<Evidence, 'type'> & {
  type: Evidence['type'] | 'Country' | 'Archive' | 'Affinity' | 'Programme'
}
export type Star = Point & {
  film?: Summary
  note?: string
  portrait?: string | null
  url?: string
  evidence: Proof[]
}
export type Field = { center: Star; neighbors: Star[]; partial: boolean }
export const key = (p: Point) =>
  (p.kind === 'Actor' || p.kind === 'Director' ? 'Person' : p.kind) + ':' + p.id
export const point = (kind: Point['kind'], id: string | number, name: string): Point => ({
  kind,
  id: String(id),
  name,
})
export const movie = (f: Pick<Summary, 'id' | 'title'>) => point('Film', f.id, f.title)
const proof = (
  type: Proof['type'],
  explanation: string,
  kind: Proof['kind'] = 'Record',
): Proof => ({ type, label: type, explanation, kind })
const star = (p: Point, ...evidence: Proof[]): Star => ({ ...p, evidence })
const filmStar = (f: Summary, ...evidence: Proof[]): Star => ({
  ...star(movie(f), ...evidence),
  film: f,
})
const studies = Object.entries(movements).map(([id, m]) => ({
  ...star(point('Movement', id, m.title)),
  note: m.text,
  url: '/timeline#study-' + id,
  examples: m.examples as number[],
}))
const rooms: Star[] = [
  ...exhibitions.map((e) => ({
    ...star(point('Exhibition', e.slug, e.title)),
    url: '/exhibitions/' + e.slug,
    note: e.introduction,
  })),
  ...eras.map((e) => ({
    ...star(point('Era', e.id, e.title)),
    url: '/timeline#' + e.id,
    note: e.start + ' – ' + (e.end ?? 'present'),
  })),
  ...regions.map((r) => ({
    ...star(point('Region', r.slug, r.name)),
    url: regionPath(r.slug),
    note: r.title,
  })),
  ...studies,
  ...registry.map((d) => ({
    ...star(point('Director', d.id, d.name)),
    portrait: d.profile,
    url: '/directors/' + d.slug,
  })),
]
function inRoom(room: Point, id: number) {
  if (room.kind === 'Movement') return studies.find((s) => s.id === room.id)?.examples.includes(id)
  if (room.kind === 'Director')
    return registry.find((d) => String(d.id) === room.id)?.films.some((f) => f.id === id)
  return museumIndex.get(id)?.rooms.includes(room.id)
}
function membership(r: Point) {
  const type =
    r.kind === 'Exhibition' || r.kind === 'Region' || r.kind === 'Movement' || r.kind === 'Era'
      ? r.kind
      : 'Programme'
  return proof(type, 'Selected for ' + r.name + ' in the museum.')
}
function unique(center: Star, items: Star[], partial = false): Field {
  const map = new Map<string, Star>()
  for (const n of items) {
    if (key(n) === key(center)) continue
    const old = map.get(key(n))
    if (!old) map.set(key(n), n)
    else old.evidence.push(...n.evidence)
  }
  return { center, neighbors: [...map.values()], partial }
}
export function localFilm(id: number, mode: Mode) {
  const record = museumFilm(id)
  return { ...record, id: catalogueId(id, mode) }
}
export const museum = point('Museum', 'rooms', 'The museum')
export const archive = point('Archive', 'local', 'My cinema')
export function personalField(p: Point, data: Personal) {
  const positive = (id: number) => data.likedIds.has(id)
  const entries = data.dna.watched
    .filter((f) => f.tmdb && !data.pending.has(f.tmdb))
    .sort(preference)
  const interests: Star[] = []
  for (const section of ['Directors', 'Genres', 'Production countries']) {
    const groups = data.dna
      .ranked(section)
      .sort(
        ([, a], [, b]) =>
          Number(b.records.some((f) => f.tmdb && positive(f.tmdb))) -
          Number(a.records.some((f) => f.tmdb && positive(f.tmdb))),
      )
    for (const [name, g] of groups.slice(0, 3)) {
      const likes = g.records.filter((f) => f.tmdb && positive(f.tmdb)).length
      const label =
        section + ' · ' + g.count + ' watched · ' + likes + ' liked or rated at least 4/5'
      const n =
        section === 'Directors' && g.id
          ? point('Director', g.id, name)
          : point('Interest', section + '|' + name, name)
      interests.push(star(n, proof('Archive', label)))
    }
  }
  for (const a of data.dna.affinities.slice(0, 3))
    interests.unshift(
      star(
        point('Interest', 'DNA|' + a.name, a.name),
        proof('Affinity', a.reason + ' ' + a.evidence, 'Reading'),
      ),
    )
  const section = p.id.split('|')[0]!
  const group =
    p.kind === 'Interest'
      ? section === 'DNA'
        ? data.dna.affinities.find((a) => a.name === p.name)?.examples
        : data.dna.ranked(section).find(([n]) => n === p.name)?.[1].records
      : undefined
  const films = (p.kind === 'Interest' ? (group ?? []) : entries).flatMap((f) => {
    const c = f.tmdb && data.lookup.get(f.tmdb)
    if (!c || data.pending.has(c.film.id)) return []
    const tags = [
      'Watched',
      f.liked && 'liked',
      f.rating && f.rating + ' / 5',
      p.kind === 'Interest' && p.name,
    ].filter(Boolean)
    return [
      filmStar(
        c.film,
        proof(
          section === 'DNA' ? 'Affinity' : 'Archive',
          tags.join(' · '),
          section === 'DNA' ? 'Reading' : 'Record',
        ),
      ),
    ]
  })
  const saved =
    p.kind === 'Archive'
      ? data.candidates
          .filter(
            (c) =>
              (data.saved.has(c.film.id) || positive(c.film.id)) &&
              !data.watched.has(c.film.id) &&
              !data.pending.has(c.film.id),
          )
          .map((c) =>
            filmStar(
              c.film,
              proof(
                'Archive',
                positive(c.film.id)
                  ? 'Liked or highly rated in your archive.'
                  : 'Saved to your watchlist.',
              ),
            ),
          )
      : []
  const highlights = [
    ...films.slice(0, 3),
    ...interests.slice(0, 2),
    ...['Genres', 'Production countries'].flatMap((s) =>
      interests.filter((i) => i.id.startsWith(s + '|')).slice(0, 1),
    ),
    ...saved.slice(0, 1),
  ]
  return unique(
    {
      ...star(p),
      note: p.kind === 'Archive' ? (data.affinity ?? 'Your archive, on this device.') : section,
    },
    p.kind === 'Archive'
      ? [
          ...highlights,
          ...[...interests, ...films, ...saved].filter((n) => !highlights.includes(n)),
        ]
      : films,
  )
}
export async function expand(
  p: Point,
  mode: Mode,
  meta: Catalogue,
  signal: AbortSignal,
): Promise<Field> {
  const id = Number(p.id)
  const center = rooms.find((r) => key(r) === key(p) && p.kind === r.kind) ?? star(p)
  if (p.kind === 'Museum') {
    const groups = ['Exhibition', 'Director', 'Region', 'Era', 'Movement'].map((k) =>
      rooms.filter((r) => r.kind === k),
    )
    return unique(
      center,
      Array.from({ length: Math.max(...groups.map((g) => g.length)) }, (_, i) =>
        groups.flatMap((g) =>
          g[i]
            ? [
                {
                  ...g[i]!,
                  evidence: [proof('Programme', 'Part of the permanent museum programme.')],
                },
              ]
            : [],
        ),
      ).flat(),
    )
  }
  if (p.kind === 'Film') {
    const canonical = source(id, mode)
    const network = await explore(id, mode, signal).catch((error) => {
      signal.throwIfAborted()
      if (!museumFilm(canonical)) throw error
      return undefined
    })
    if (!network) {
      const film = localFilm(canonical, mode)
      const recorded = rooms
        .filter((r) => r.kind !== 'Director' && inRoom(r, canonical))
        .map((r) => ({ ...r, evidence: [membership(r)] }))
      const makers = directors(film, mode).map((d) =>
        star(
          point('Director', d.id, d.name),
          proof('Director', d.name + ' directed ' + film.title + '.'),
        ),
      )
      const readings = (museumIndex.get(canonical)?.tags ?? []).map((t) =>
        star(point('Theme', t, t), proof('Theme', 'Curatorial theme · ' + t, 'Reading')),
      )
      return unique(filmStar(film), [...makers, ...recorded, ...readings], true)
    }
    const f = network.center
    const links = network.edges.map((e) => filmStar(e.film, ...e.evidence))
    const makers = directors(f, mode).map((d) =>
      star(
        point('Director', d.id, d.name),
        proof('Director', d.name + ' directed ' + f.title + '.'),
      ),
    )
    const cast = f.cast.flatMap((a) =>
      a.id
        ? [
            star(
              point('Actor', a.id, a.name),
              proof(
                'Cast',
                a.name + ' appears in ' + f.title + (a.role ? ' as ' + a.role : '') + '.',
              ),
            ),
          ]
        : [],
    )
    const themes = (Object.keys(concepts) as Concept[]).flatMap((t) => {
      const hit = evidenceFor(f, t)
      const why = museumIndex.get(canonical)?.tags.includes(t)
        ? 'Curatorial theme'
        : hit.keyword
          ? 'Keyword “' + hit.keyword + '”'
          : hit.overview
            ? 'Synopsis mentions “' + hit.overview + '”'
            : ''
      return why ? [star(point('Theme', t, t), proof('Theme', why + ' · ' + t, 'Reading'))] : []
    })
    const places = f.countries.map((c) =>
      star(
        point('Country', c.code, c.name),
        proof('Country', 'Production country listed for ' + f.title + '.'),
      ),
    )
    const programme = rooms
      .filter((r) => r.kind !== 'Director' && inRoom(r, canonical))
      .map((r) => ({ ...r, evidence: [membership(r)] }))
    return unique(
      filmStar(f),
      [
        ...links.slice(0, 3),
        ...makers,
        ...cast.slice(0, 1),
        ...themes.slice(0, 1),
        ...places,
        ...programme,
        ...links.slice(3),
        ...themes.slice(1),
        ...cast.slice(1),
      ],
      network.partial,
    )
  }
  if (p.kind === 'Director') {
    const local = directedBy(id).map((f) => localFilm(f.id, mode))
    let person: Profile | undefined
    if (mode === 'live' || !local.length)
      try {
        person = await get<Profile>('people/' + id, signal)
      } catch (e) {
        signal.throwIfAborted()
        if (!local.length) throw e
      }
    const films = [
      ...new Map([...local, ...(person?.films ?? [])].map((f) => [f.id, f])).values(),
    ].sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
    const sample = films.slice(0, 6)
    const details = await discoveryDetails(
      sample.map((f) => f.id),
      signal,
    )
    const collaborators = new Map<number, { name: string; films: Set<string> }>()
    for (const f of details.values())
      for (const a of f.cast) {
        if (!a.id || a.id === id) continue
        const c = collaborators.get(a.id) ?? { name: a.name, films: new Set<string>() }
        c.films.add(f.title + ' (' + f.year + ')')
        collaborators.set(a.id, c)
      }
    const cast = [...collaborators].flatMap(([n, c]) =>
      c.films.size > 1
        ? [
            star(
              point('Actor', n, c.name),
              proof('Cast', 'Appears in ' + [...c.films].join(' and ') + '.'),
            ),
          ]
        : [],
    )
    const works = films.map((f) =>
      filmStar(details.get(f.id) ?? f, proof('Director', p.name + ' directed ' + f.title + '.')),
    )
    return unique(
      {
        ...center,
        portrait: person?.portrait?.path ?? center.portrait,
        url: '/directors/' + id,
        note: [person?.birthplace, films.length + ' directing credits found']
          .filter(Boolean)
          .join(' · '),
      },
      [...works.slice(0, 3), ...cast, ...works.slice(3)],
      details.size < sample.length || (!person && mode === 'live'),
    )
  }
  if (p.kind === 'Actor' || p.kind === 'Country') {
    const actor = p.kind === 'Actor'
    const result = await pool([actor ? { cast: id } : { country: p.id }], mode, signal)
    if (actor)
      return unique(
        center,
        result.films
          .slice(0, 16)
          .map((f) => filmStar(f, proof('Cast', 'TMDB lists ' + p.name + ' in the cast.'))),
        result.partial,
      )
    const candidates = result.films.slice(0, 10)
    const details = await discoveryDetails(
      candidates.map((f) => f.id),
      signal,
    )
    const items = candidates.flatMap(({ id }) => {
      const f = details.get(id)
      return f?.countries.some((c) => c.code === p.id)
        ? [filmStar(f, proof('Country', 'Production country · ' + p.name))]
        : []
    })
    return unique(center, items, result.partial || details.size < candidates.length)
  }
  if (p.kind === 'Theme') {
    const result = await discover(interpret('', { ...empty, mood: p.id }), meta, mode, signal)
    return unique(
      center,
      result.items.map((i) => filmStar(i.film, proof('Theme', i.why, 'Reading'))),
      result.partial,
    )
  }
  const films = startingFilms
    .filter((f) => inRoom(p, f.id))
    .map((f) => filmStar(localFilm(f.id, mode), membership(p)))
  return unique(center, films)
}
