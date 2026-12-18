import { afterEach, expect, it, vi } from 'vitest'
import type { Film } from '../../src/types/films'
import { backup, fullMetadata, type Row, type Identity } from '../../src/features/personal/store'
import { analyse } from '../../src/features/personal/analysis'
import { ingest } from '../../src/features/personal/importer'
import { counts, enrich, plan, resolveFilm, retry } from '../../src/features/personal/match'
import { start, stop, useQueue } from '../../src/features/personal/queue'
import { CatalogueError } from '../../src/data/films'

const records = new Map<string, Row>()
vi.mock('../../src/features/personal/store', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/features/personal/store')>()),
  read: async () => [...records.values()],
  change: async (_mode: string, edit: (rows: Map<string, Row>) => void) => edit(records),
}))
afterEach(() => {
  records.clear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
const film: Film = {
  id: 7,
  title: 'Rain',
  original: 'వాన',
  year: 2001,
  releaseDate: '2001-07-22',
  alternateTitles: ['Vaana'],
  language: 'te',
  poster: { path: '/a.jpg' },
  backdrop: { path: '/b.jpg' },
  genres: [{ id: 1, name: 'Drama' }],
  countries: [{ code: 'IN', name: 'India' }],
  runtime: 100,
  crew: [
    { name: 'D', role: 'Director' },
    { name: 'W', role: 'Writer' },
  ],
  cast: [{ name: 'A', role: null }],
  synopsis: null,
  rating: null,
  votes: null,
  trailers: [],
  related: [],
}
function add(key: string, values: Partial<Identity> = {}): Identity {
  const row: Identity = {
    key: 'film:' + key,
    kind: 'film',
    title: 'వాన',
    year: 2001,
    added: 1,
    updated: 1,
    watched: true,
    status: 'pending',
    ...values,
  }
  records.set(row.key, row)
  return row
}
const films = () => [...records.values()].filter((r) => r.kind === 'film')
const meta = () =>
  new Map([...records.values()].filter((r) => r.kind === 'meta').map((m) => [m.id, m]))
const run = (queue = films()) => enrich('fixture', queue, meta(), new AbortController().signal)
it('resumes from a saved mapping after detail failure and skips complete records', async () => {
  const f = add('a', { review: 'private', liked: true, rating: 4.5 })
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ pages: 1, films: [film] }))
    .mockResolvedValueOnce(Response.json({}, { status: 404 }))
    .mockResolvedValueOnce(Response.json(film))
  vi.stubGlobal('fetch', fetch)
  await run()
  expect(counts(films(), meta())).toMatchObject({ matched: 1, failed: 1, enriched: 0 })
  expect(plan(films(), meta(), [], [])).toHaveLength(0)
  await run(plan(films(), meta(), [], [], true))
  expect(fetch.mock.calls.map((c) => c[0])).toEqual([
    '/api/films?query=' + encodeURIComponent(f.title) + '&year=2001',
    '/api/films/7',
    '/api/films/7',
  ])
  expect(plan(films(), meta(), [], [])).toHaveLength(0)
  expect(records.get(f.key)).toMatchObject({
    rating: 4.5,
    review: 'private',
    liked: true,
    status: 'automatic',
  })
  const restored = backup.parse(
    JSON.parse(
      JSON.stringify({
        schema: 1,
        exported: new Date().toISOString(),
        records: [...records.values()],
      }),
    ),
  )
  expect(restored.records.find((r) => r.kind === 'meta')).toMatchObject({
    backdrop: '/b.jpg',
    poster: '/a.jpg',
    releaseDate: '2001-07-22',
    enriched: true,
  })
  const stats = analyse(films(), [], meta())
  expect(stats.minutes).toBe(100)
  for (const [group, label] of Object.entries({
    Genres: 'Drama',
    Directors: 'D',
    Actors: 'A',
    'Production countries': 'India',
    'Original language': 'te',
  }))
    expect(stats.ranked(group).map((v) => v[0])).toEqual([label])
})
it('deduplicates requests, distinguishes ambiguity and permits correction', async () => {
  add('1', { title: 'Vaana' })
  add('2', { title: 'Vaana' })
  add('3', { title: 'Rain' })
  add('4', { title: 'Unknown' })
  const fetch = vi.fn(async (path: string) => {
    if (path.includes('query=Rain'))
      return Response.json({ pages: 1, films: [film, { ...film, id: 9 }] })
    if (path.includes('Unknown')) return Response.json({ pages: 0, films: [] })
    if (path.includes('query=')) return Response.json({ pages: 1, films: [film] })
    return Response.json(film)
  })
  vi.stubGlobal('fetch', fetch)
  await run()
  expect(fetch).toHaveBeenCalledTimes(4)
  expect(counts(films(), meta())).toMatchObject({ review: 1, unmatched: 1, enriched: 2 })
  const review = films().find((f) => f.status === 'review')!
  await resolveFilm('fixture', review, 7, true)
  expect(fetch).toHaveBeenCalledTimes(4)
  expect(records.get(review.key)).toMatchObject({ status: 'confirmed', tmdb: 7 })
  expect(analyse(films(), [], meta()).watched).toHaveLength(2)
  expect(films()).toHaveLength(4)
})
it('prioritizes visible, diary, liked and saved records and caps active requests', async () => {
  const all = Array.from({ length: 8 }, (_, i) =>
    add(String(i), { tmdb: i + 1, status: 'confirmed', liked: i === 4, saved: i === 3 }),
  )
  const queue = plan(all, meta(), [all[7]!], [all[6]!.key])
  expect(queue.slice(0, 4).map((f) => f.tmdb)).toEqual([8, 7, 5, 4])
  let active = 0,
    peak = 0
  vi.stubGlobal('fetch', async (path: string) => {
    peak = Math.max(peak, ++active)
    await new Promise((resolve) => setTimeout(resolve, 2))
    active--
    return Response.json({ ...film, id: Number(path.split('/').pop()) })
  })
  await run(queue)
  expect(peak).toBe(3)
  expect(meta().size).toBe(8)
})
it('pauses and resumes after matching without restarting the search', async () => {
  add('x')
  let first = true
  const fetch = vi.fn(async (path: string) => {
    if (path.endsWith('status')) return Response.json({ mode: 'fixture', configured: true })
    if (path.includes('query=')) return Response.json({ pages: 1, films: [film] })
    if (first) {
      first = false
      stop('fixture', true)
    }
    return Response.json(film)
  })
  vi.stubGlobal('fetch', fetch)
  await start('fixture', films(), meta())
  expect(useQueue.getState().fixture.phase).toBe('paused')
  expect(meta().size).toBe(0)
  await start('fixture', plan(films(), meta(), [], []), meta())
  expect(fetch.mock.calls.filter((c) => c[0].includes('query='))).toHaveLength(1)
  expect(meta().size).toBe(1)
})
it('honours Retry-After before retrying', async () => {
  vi.useFakeTimers({ now: 100000 })
  const task = vi
    .fn()
    .mockRejectedValueOnce(
      new CatalogueError(new Response(null, { status: 429, headers: { 'Retry-After': '5' } })),
    )
    .mockResolvedValueOnce(1)
  const result = retry(task, new AbortController().signal)
  await vi.advanceTimersByTimeAsync(4999)
  expect(task).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(1)
  expect(await result).toBe(1)
})
it('keeps URI identity after promotion, backup and repeated imports', () => {
  const initial = { path: 'watched.csv', text: 'Date,Name,Year\n2021-01-01,Rain,2001' }
  ingest([initial], records)
  const sources = ['watched', 'ratings', 'likes/films', 'watchlist', 'diary', 'reviews'].map(
    (name) => ({
      path: name + '.csv',
      text: 'Name,Year,Letterboxd URI,Rating,Watched Date,Review\nRain,2001,https://boxd.it/ABC,4,2021-01-02,Example',
    }),
  )
  ingest(sources, records)
  ingest(sources, records)
  expect(films()).toHaveLength(1)
  expect(films()[0]).toMatchObject({
    saved: true,
    rating: 4,
    liked: true,
    watched: true,
    review: 'Example',
  })
  expect([...records.values()].filter((r) => r.kind === 'diary')).toHaveLength(1)
  const old = fullMetadata(film)
  delete old.enriched
  expect(
    plan([{ ...films()[0]!, tmdb: 7, status: 'confirmed' }], new Map([[7, old]]), [], []),
  ).toHaveLength(1)
})

it('uses a verified museum identity without title search and preserves manual corrections', async () => {
  const f = add('known', { title: 'Good Will Hunting', year: 1997 })
  const fetch = vi.fn(async (path: string) =>
    Response.json({ ...film, id: Number(path.split('/').pop()) }),
  )
  vi.stubGlobal('fetch', fetch)
  await enrich('live', [f], meta(), new AbortController().signal)
  expect(fetch.mock.calls.map((c) => c[0])).toEqual(['/api/films/489'])
  await resolveFilm('live', films()[0]!, 7, true)
  await enrich('live', [f], meta(), new AbortController().signal)
  expect(records.get(f.key)).toMatchObject({ tmdb: 7, status: 'confirmed', title: f.title })
})

it('keeps separate film URIs and same-day viewings across backup and re-import', () => {
  const files = [
    {
      path: 'watched.csv',
      text: 'Name,Year,Letterboxd URI\nRain,2001,https://boxd.it/AAA\nRain,2001,https://boxd.it/BBB',
    },
    {
      path: 'diary.csv',
      text: 'Name,Year,Letterboxd URI,Watched Date,Rewatch\nRain,2001,https://boxd.it/AAA,2019-01-01,\nRain,2001,https://boxd.it/AAA,2019-01-01,Yes',
    },
  ]
  ingest(files, records)
  const restored = backup.parse(
    JSON.parse(
      JSON.stringify({
        schema: 1,
        exported: new Date().toISOString(),
        records: [...records.values()],
      }),
    ),
  )
  const rows = new Map(restored.records.map((r) => [r.key, r]))
  expect(ingest(files, rows).added).toBe(0)
  expect([...rows.values()].filter((r) => r.kind === 'film')).toHaveLength(2)
  const diary = [...rows.values()].filter((r) => r.kind === 'diary')
  expect(diary).toHaveLength(2)
  expect(diary.filter((e) => e.rewatch)).toHaveLength(1)
})
