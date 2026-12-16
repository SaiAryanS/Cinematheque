import { expect, it } from 'vitest'
import { filters } from '../../src/data/films'
import { parseSaved } from '../../src/features/films/watchlist'

it('keeps title search distinct from discovery', () => {
  const p = new URLSearchParams(
    'view=search&query=雨&language=te&sort=newest&genre=18&year=2001&page=2',
  )
  expect(Object.fromEntries(filters(p))).toEqual({ query: '雨', year: '2001', page: '2' })
  p.delete('view')
  expect(Object.fromEntries(filters(p))).toEqual({
    language: 'te',
    genre: '18',
    year: '2001',
    sort: 'newest',
    page: '2',
  })
})
it('ignores malformed or stale browser records', () => {
  const entry = {
    id: 2,
    original: null,
    title: 'Film',
    year: null,
    language: 'it',
    poster: null,
    savedAt: Date.now(),
  }
  expect(parseSaved('!')).toEqual([])
  expect(
    parseSaved(
      JSON.stringify([null, 4, {}, entry, { ...entry, id: -3 }, { ...entry, savedAt: 0 }]),
    ),
  ).toEqual([entry])
})
