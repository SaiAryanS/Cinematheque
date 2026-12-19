import { get } from '../../data/films'
import type { Film, Mode, Summary } from '../../types/films'
import registry from '../directors/registry.json'
import { exhibitions } from '../museum/content'
import { eras, films as timeline, movements } from '../timeline/content'
import { regions } from '../atlas/regions'
import { diverse, pool, presented, type Query } from './pool'
import { concepts, type Concept } from './vocabulary'
import { discoveryDetails, evidenceFor, museumIndex, records } from './engine'

export const journeys = [
  [
    'The Search for Identity',
    'Follow a young writer from the factory gate to two very different classrooms, then into a world where even a name can be taken away.',
    [45316, 207, 489, 129],
  ],
  [
    'The Language of Longing',
    'Listen for the distance between a letter, a chance meeting and a conversation years in the making.',
    [191714, 843, 666277, 441717],
  ],
  [
    'Cinema and Time',
    'Move from a school reunion into the rooms of a fading memory and across generations of one family.',
    [441717, 38, 253533],
  ],
  [
    'The Architecture of an Image',
    'Trace a line of symmetry from a hotel to an ocean, then watch a tiny figure change the scale of a landscape.',
    [120467, 87827, 157336, 335984],
  ],
  [
    'The Indian Cinematic Imagination',
    'From a mythological wedding to a family across lifetimes, then a village childhood and a young writer’s struggle for freedom.',
    [158023, 253533, 5801, 45316],
  ],
  [
    'Beyond Borders',
    'A family in Tokyo, children in Bengal and a household in Mexico City. Watch how ordinary routines make relationships visible.',
    [18148, 5801, 426426],
  ],
] as const

const weights = {
  Keyword: 7,
  Director: 12,
  Cast: 9,
  Technique: 10,
  Narrative: 10,
  Movement: 9,
  Theme: 7,
  Exhibition: 3,
  Era: 2,
  Region: 2,
  Genre: 1,
}
export type Relation = keyof typeof weights
export type Evidence = {
  type: Relation
  kind: 'Record' | 'Reading'
  label: string
  explanation: string
  personId?: number
}
export type Edge = { film: Summary; evidence: Evidence[]; score: number }
type Node = Summary & Partial<Pick<Film, 'crew' | 'cast' | 'genres' | 'keywords' | 'synopsis'>>
type Credit = { id: number; name: string }
const credits = new Map<number, Credit[]>()
const local = new Map<number, Summary>()
for (const [id, s] of museumIndex) {
  const m = records[id]
  credits.set(id, [...(m?.directors ?? [])])
  local.set(id, {
    id,
    title: s.title,
    year: s.year,
    original: m?.original ?? null,
    language: m?.language ?? null,
    poster: m?.poster ? { path: m.poster } : null,
  })
}
for (const director of registry)
  for (const f of director.films) {
    const list = credits.get(f.id)
    if (list && !list.some((d) => d.id === director.id))
      list.push({ id: director.id, name: director.name })
  }
for (const movement of Object.values(movements))
  for (const id of movement.examples) {
    const f = timeline[id]
    if (f && !local.has(id))
      local.set(id, {
        id,
        title: f.title,
        year: f.year,
        original: null,
        language: null,
        poster: null,
      })
  }
export const museumFilm = (id: number) => local.get(id)!
export const startingFilms = [...local.values()]
export const filmmakers = [...new Map([...credits.values()].flat().map((d) => [d.id, d])).values()]
export function directedBy(id: number) {
  return startingFilms.filter((f) => credits.get(f.id)?.some((d) => d.id === id))
}
export function catalogueId(id: number, mode: Mode) {
  return mode === 'fixture' ? (records[id]?.fixtureId ?? id) : id
}
export function source(id: number, mode: Mode) {
  if (mode === 'live') return id
  if (records[id]?.fixtureId) return -1
  return startingFilms.find((f) => records[f.id]?.fixtureId === id)?.id ?? id
}

// Readings follow the Beyond the Frame studies and the museum's notes on memory.
// These comparisons describe what to look for, never a claim of influence.
const readings: [Relation, number[], string, string][] = [
  [
    'Technique',
    [120467, 87827],
    'Symmetry',
    'Compare the hotel’s carefully balanced interiors with the mirrored sky and ocean.',
  ],
  [
    'Technique',
    [335984, 157336, 87827],
    'Scale',
    'Look for a small figure or vessel that gives a vast space its scale.',
  ],
  [
    'Technique',
    [843, 205017, 376047],
    'Expressive colour',
    'Watch how changes in colour carry the emotional weight of a scene.',
  ],
  [
    'Narrative',
    [38, 253533, 334541],
    'Nonlinear time',
    'Both interrupt chronology to bring an earlier relationship into the present.',
  ],
  [
    'Narrative',
    [441717, 666277],
    'Reunion',
    'A meeting in adulthood brings an earlier bond back into focus.',
  ],
  [
    'Narrative',
    [191714, 894803],
    'Letters',
    'Written correspondence draws two people into a relationship.',
  ],
]
export function directors(f: Node, mode: Mode) {
  const names = f.crew
    ?.filter((d) => d.role === 'Director' && d.id)
    .map((d) => ({ id: d.id!, name: d.name }))
  return names?.length ? names : (credits.get(source(f.id, mode)) ?? [])
}
export function connect(a: Film, b: Node, mode: Mode): Edge | undefined {
  if (a.id === b.id) return
  const left = source(a.id, mode),
    right = source(b.id, mode)
  const x = museumIndex.get(left),
    y = museumIndex.get(right)
  const evidence: Evidence[] = []
  function add(type: Relation, label: string, explanation: string, personId?: number) {
    evidence.push({
      type,
      label,
      explanation,
      personId,
      kind: ['Technique', 'Narrative', 'Theme'].includes(type) ? 'Reading' : 'Record',
    })
  }
  for (const d of directors(a, mode))
    if (directors(b, mode).some((c) => c.id === d.id))
      add('Director', d.name, d.name + ' directed both films.', d.id)
  for (const c of a.cast)
    if (c.id && b.cast?.some((p) => p.id === c.id))
      add('Cast', c.name, c.name + ' appears in both casts.', c.id)
  for (const [type, ids, label, note] of readings)
    if (ids.includes(left) && ids.includes(right)) add(type, label, note)
  for (const m of Object.values(movements))
    if (m.examples.includes(left) && m.examples.includes(right))
      add(
        'Movement',
        m.title,
        'Cinema Through Time pairs these films in its study of ' + m.title + '.',
      )
  const keyword = a.keywords?.find((k) => b.keywords?.includes(k))
  if (keyword)
    add('Keyword', keyword, 'Both catalogue records carry the keyword “' + keyword + '”.')
  const shared = (Object.keys(concepts) as Concept[]).filter((tag) => {
    const first = evidenceFor(a, tag)
    if (!x?.tags.includes(tag) && !first.keyword && !first.overview) return false
    if (y?.tags.includes(tag)) return true
    if (!b.crew) return false
    const second = evidenceFor(b, tag)
    return second.keyword || second.overview
  })
  if (shared.length)
    add(
      'Theme',
      shared[0]!,
      'Read both films through ' + shared.slice(0, 3).join(' and ').toLowerCase() + '.',
    )
  const together = (key: string) => x?.rooms.includes(key) && y?.rooms.includes(key)
  for (const e of exhibitions)
    if (together(e.slug)) add('Exhibition', e.title, 'Both feature in “' + e.title + '”.')
  for (const e of eras)
    if (together(e.id))
      add(
        'Era',
        e.title,
        'Both are landmarks in “' + e.title + '” (' + e.start + '–' + (e.end ?? 'present') + ').',
      )
  for (const r of regions)
    if (together(r.slug))
      add('Region', r.name, 'Both appear in the ' + r.name + ' gallery, “' + r.title + '”.')
  const genres = a.genres.filter((g) => b.genres?.some((h) => h.id === g.id))
  if (genres.length)
    add(
      'Genre',
      genres[0]!.name,
      'Shared catalogue genres · ' + genres.map((g) => g.name).join(', ') + '.',
    )
  if (!evidence.length) return
  evidence.sort((l, r) => weights[r.type] - weights[l.type])
  return {
    film: b,
    evidence,
    score: evidence.reduce((n, e) => n + weights[e.type], 0) + Math.min(3, shared.length),
  }
}

export type Network = { center: Film; edges: Edge[]; partial: boolean }
const cache = new Map<string, { until: number; network: Network }>()
export async function explore(id: number, mode: Mode, signal: AbortSignal): Promise<Network> {
  const key = mode + ':' + id
  const cached = cache.get(key)
  if (cached && cached.until > Date.now()) return cached.network
  const center = await get<Film>('films/' + id, signal)
  if (center.id !== id) throw Error('Unexpected film')
  const links = new Map<number, Edge>()
  const rank = () => [...links.values()].sort((a, b) => b.score - a.score || a.film.id - b.film.id)
  for (const f of startingFilms) {
    const edge = connect(center, { ...f, id: catalogueId(f.id, mode) }, mode)
    if (edge) links.set(edge.film.id, edge)
  }
  // One hop only. TMDB recommendations nominate candidates but never count as evidence.
  const queries: Query[] = [{ movie: id, feed: 'similar' }, { movie: id }]
  const director = directors(center, mode)[0]
  if (director) queries.push({ crew: director.id })
  const actor = center.cast.find((c) => c.id)
  if (actor?.id) queries.push({ cast: actor.id })
  if (center.keywords?.[0]) queries.push({ keyword: center.keywords[0] })
  const external = await pool(queries, mode, signal)
  const ranked = rank()
  const ids = [...new Set([...external.films, ...center.related].map((f) => f.id))].filter(
    (n) => n !== id,
  )
  const queue = [
    ...new Set([
      ...ids.filter((n) => !museumIndex.has(source(n, mode))).slice(0, 9),
      ...ranked
        .slice(0, 6)
        .filter((e) => !e.film.poster)
        .slice(0, 2)
        .map((e) => e.film.id),
      ...ids,
      ...ranked.map((e) => e.film.id),
    ]),
  ].slice(0, 12)
  const details = await discoveryDetails(queue, signal)
  for (const [next, film] of details) {
    const edge = connect(center, film, mode)
    if (edge) links.set(next, edge)
    else links.delete(next)
  }
  const partial = external.partial || details.size < queue.length
  const ordered = rank()
  const head = diverse(
    ordered,
    (e) =>
      details.get(e.film.id) ?? { ...e.film, crew: [], countries: [], genres: [], votes: null },
    (e) => e.score,
    (n) => museumIndex.has(source(n, mode)),
    6,
  )
  const network = { center, edges: [...head, ...ordered.filter((e) => !head.includes(e))], partial }
  if (mode === 'live') presented(head.map((e) => e.film.id))
  if (!partial) {
    if (cache.size >= 12) cache.delete(cache.keys().next().value!)
    cache.set(key, { until: Date.now() + 300000, network })
  }
  return network
}
