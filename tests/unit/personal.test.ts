import { expect, it } from 'vitest'
import { analyse } from '../../src/features/personal/analysis'
import { exact } from '../../src/features/personal/match'
import { csv, ingest } from '../../src/features/personal/importer'
import { backup, type Row } from '../../src/features/personal/store'
it('imports repeats, ratings and undated watches idempotently', () => {
  const rows = new Map<string, Row>(),
    files = [
      { path: 'watched.csv', text: 'Date,Name,Year\n2002-02-02,雨,1955\n2002-03-03,雨,2010' },
      {
        path: 'diary.csv',
        text: 'Name,Year,Watched Date,Rating,Rewatch\n雨,1955,2020-01-01,4.5,\n雨,1955,2020-01-01,4,Yes',
      },
      { path: 'deleted/watched.csv', text: 'Name,Year\nOther,2001' },
    ]
  ingest(files, rows)
  expect(ingest(files, rows).added).toBe(0)
  const all = [...rows.values()],
    films = all.filter((r) => r.kind === 'film'),
    entries = all.filter((r) => r.kind === 'diary')
  const result = analyse(films, entries, new Map())
  expect([result.watched.length, result.entries.length, result.knownViewings]).toEqual([2, 2, 0])
  expect(entries.filter((e) => e.rewatch)).toHaveLength(1)
  expect(
    exact(films[0]!, [
      { id: 1, title: '雨', year: 1955 },
      { id: 2, title: '雨', year: 1955 },
      { id: 3, title: '雨', year: 2010 },
    ]),
  ).toHaveLength(2)
  expect(
    backup.safeParse({ schema: 1, exported: new Date().toISOString(), records: all }).success,
  ).toBe(true)
  expect(
    backup.safeParse({ schema: 1, exported: new Date().toISOString(), records: entries }).success,
  ).toBe(false)
})
it('reads multiline international CSV and skips malformed rows', () => {
  expect(csv('\uFEFFName,Review\r\n"Film, A","one\n""two"""')[1]).toEqual(['Film, A', 'one\n"two"'])
  expect(() => csv('"')).toThrow()
  const rows = new Map<string, Row>()
  expect(
    ingest([{ path: 'ratings.csv', text: 'Name,Year,Rating\nFilm,2000,5.3' }], rows).invalid,
  ).toBe(1)
  const input =
    'Name,Year\n' + Array.from({ length: 5000 }, (_, i) => 'Film ' + i + ',2001').join('\n')
  expect(ingest([{ path: 'watched.csv', text: input }], rows).added).toBe(5000)
})

it('counts runtimes separately for unique films and dated repeat visits', () => {
  const records = new Map<string, Row>()
  ingest(
    [
      {
        path: 'diary.csv',
        text: 'Name,Year,Watched Date,Rewatch,Rating\nA,2000,2020-02-01,,4\nA,2000,2021-01-02,Yes,5\nB,1995,2021-01-03,,',
      },
    ],
    records,
  )
  const rows = [...records.values()],
    films = rows
      .filter((r) => r.kind === 'film')
      .map((f) => ({ ...f, tmdb: f.title === 'A' ? 1 : 2 }))
  const result = analyse(
    films,
    rows.filter((r) => r.kind === 'diary'),
    new Map([
      [
        1,
        {
          kind: 'meta',
          key: 'meta:1',
          id: 1,
          title: 'A',
          runtime: 90,
          countries: ['India', 'France'],
          genres: ['Drama'],
          original: 'A',
          language: 'hi',
          updated: 1,
          year: 2000,
          poster: null,
        },
      ],
    ]),
  )
  expect([result.minutes, result.coverage, result.recordedMinutes, result.knownViewings]).toEqual([
    90, 1, 180, 2,
  ])
  expect(result.ranked('Production countries')).toHaveLength(2)
  expect(result.affinities).toHaveLength(0)
})

it('retains distinct vowel signs and joins later URL evidence without losing history', () => {
  const rows = new Map<string, Row>()
  ingest(
    [{ path: 'diary.csv', text: 'Name,Year,Watched Date\nకల,2001,2020-01-01\nకాల,2001,2020-01-02' }],
    rows,
  )
  ingest(
    [{ path: 'watched.csv', text: 'Name,Year,Letterboxd URI\nకల,2001,https://boxd.it/ABC' }],
    rows,
  )
  expect([...rows.values()].filter((r) => r.kind === 'film')).toHaveLength(2)
  expect([...rows.values()].filter((r) => r.kind === 'diary' && rows.has(r.film))).toHaveLength(2)
})
it('imports nested likes and list descriptions while excluding private fields', () => {
  const rows = new Map<string, Row>()
  ingest(
    [
      { path: 'likes/films.csv', text: 'Name,Year\nRain,2001' },
      {
        path: 'lists/seasons.csv',
        text: 'Letterboxd list export v7\nName,Description\nSeasons,Weather changes\n\nPosition,Name,Year,Description\n1,Rain,2001,First showers',
      },
      { path: 'profile.csv', text: 'Username,Email\nVisitor,hidden@example.invalid' },
    ],
    rows,
  )
  expect([...rows.values()].find((r) => r.kind === 'film')?.liked).toBe(true)
  expect([...rows.values()].find((r) => r.kind === 'collection')?.items[0]?.note).toBe(
    'First showers',
  )
  expect(JSON.stringify([...rows.values()])).not.toContain('hidden')
})
