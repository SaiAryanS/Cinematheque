import { expect, it } from 'vitest'
import { eras, films, movements, sources, type Landmark } from '../../src/features/timeline/content'
import { exhibitionForFilm } from '../../src/features/museum/content'

it('orders ten historical galleries with forty distinct dated landmarks', () => {
  expect(eras.map((e) => e.start)).toEqual([
    1895, 1927, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020,
  ])
  expect(new Set(eras.map((e) => e.id)).size).toBe(10)
  expect(eras.at(-1)?.end).toBeNull()
  const ids = eras.flatMap((e) => e.works.map(([id]) => id))
  expect(new Set(ids).size).toBe(40)
  expect(eras.map((era) => era.works.map(([id]) => id))).toEqual([
    [775, 234, 961, 19],
    [3082, 15, 289, 5156],
    [872, 346, 5801, 158023],
    [269, 422, 429, 62],
    [238, 12259, 578, 11],
    [78, 105, 29971, 12477],
    [329, 680, 489, 603],
    [843, 120, 155, 10315],
    [157336, 120467, 459713, 496243],
    [579974, 545611, 872585, 693134],
  ])
  for (const era of eras) {
    expect(era.works).toHaveLength(4)
    expect(era.developments.length).toBeGreaterThanOrEqual(3)
    expect(era.sources.every((id) => sources[id]?.url.startsWith('https://'))).toBe(true)
    for (const [id, note] of era.works) {
      const film = films[id] as Landmark
      expect(film.id).toBe(id)
      expect(film.directors.length).toBeGreaterThan(0)
      expect(film.premiere ?? film.year).toBeGreaterThanOrEqual(era.start)
      expect(film.year).toBeLessThanOrEqual(era.end ?? Infinity)
      expect(note.trim()).toBeTruthy()
    }
  }
  expect(ids.filter((id) => exhibitionForFilm(id))).toEqual([489, 843, 157336, 120467])
  expect(films[289]).toMatchObject({ premiere: 1942, year: 1943 })
})

it('links every movement and tradition to verified examples and sources', () => {
  expect(Object.keys(movements)).toHaveLength(10)
  expect(new Set(eras.flatMap((e) => e.movements)).size).toBe(10)
  for (const m of Object.values(movements)) {
    expect(m.examples.length).toBeGreaterThanOrEqual(2)
    expect(m.examples.every((id) => films[id]?.title)).toBe(true)
    expect(m.sources.every((id) => sources[id])).toBe(true)
  }
})

it('connects Savitri’s two Telugu landmarks through verified film and director IDs', () => {
  for (const [id, year, director, other] of [
    [158023, 1957, 1139297, 459713],
    [459713, 2018, 1508808, 158023],
  ] as const) {
    expect(films[id]).toMatchObject({ year, language: 'te', directors: [{ id: director }] })
    expect(eras.flatMap((e) => e.works).find(([key]) => key === id)?.[2]).toBe(other)
  }
})
