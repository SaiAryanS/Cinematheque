import { it, expect } from 'vitest'
import { directors, chronological } from '../../src/features/directors/content'
import { exhibitionForFilm } from '../../src/features/museum/content'
import type { Profile } from '../../src/types/films'

it('links thirteen unique profiles to six verified releases and distinct readings each', () => {
  expect(directors).toHaveLength(13)
  expect(new Set(directors.map((d) => d.slug)).size).toBe(13)
  expect(new Set(directors.map((d) => d.id)).size).toBe(13)
  const notes = directors.flatMap((d) => d.essentials)
  expect(new Set(notes.map((f) => f.note)).size).toBe(78)
  for (const d of directors) {
    expect(d.essentials).toHaveLength(6)
    expect(new Set(d.essentials.map((f) => f.id)).size).toBe(6)
    expect(d.career.every((event, i) => event.year >= (d.career[i - 1]?.year ?? 0))).toBe(true)
    expect(d.traits.length).toBeGreaterThanOrEqual(3)
    expect(d.essentials.every((f) => f.milestone && f.note && d.career.includes(f))).toBe(true)
  }
  expect(directors.find((d) => d.id === 21684)?.essentials.map((f) => f.title)).toEqual([
    'Memories of Murder',
    'Mother',
    'Snowpiercer',
    'Okja',
    'Parasite',
    'Mickey 17',
  ])
  expect(notes.filter((f) => exhibitionForFilm(f.id)).map((f) => f.id)).toEqual([
    157336, 335984, 843, 120467,
  ])
})
it('keeps undated films last in both orders without mutating credits', () => {
  const films: Profile['films'] = [null, 2007, 1998].map((year, i) => ({
    year,
    title: 'Film',
    id: i + 1,
    backdrop: null,
    poster: null,
    language: null,
    original: null,
  }))
  expect(chronological(films, true).map((f) => f.year)).toEqual([1998, 2007, null])
  expect(chronological(films, false).map((f) => f.year)).toEqual([2007, 1998, null])
  expect(films[0]?.year).toBeNull()
})

it('keeps the Apu Trilogy together while dating the career independently', () => {
  const ray = directors.find((d) => d.slug === 'satyajit-ray')!
  expect(ray.id).toBe(12160)
  expect(ray.essentials.map((f) => [f.id, f.year])).toEqual([
    [5801, 1955],
    [897, 1956],
    [896, 1959],
    [822, 1958],
    [35790, 1964],
    [60567, 1963],
  ])
  expect(ray.career.find((e) => e.year === 1992)?.title).toContain('Academy Award')
})
