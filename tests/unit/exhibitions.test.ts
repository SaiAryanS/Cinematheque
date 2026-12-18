import { it, expect } from 'vitest'
import { exhibitions, exhibitionForFilm, filmCount } from '../../src/features/museum/content'
import { programmes } from '../../src/features/museum/exhibitions/programme'
import films from '../../src/features/museum/exhibitions/films.json'

it('pairs all 27 references with distinct notes and navigable chapters', () => {
  const notes = new Set<string>()
  const ids = new Set<number>()
  expect(exhibitions).toHaveLength(3)
  for (const item of exhibitions) {
    expect(filmCount(item.slug)).toBe(9)
    const programme = programmes[item.slug]
    expect(programme.centrepiece.film).toEqual(films[item.slug].featured)
    expect(new Set(programme.chapters.map((c) => c.id)).size).toBe(3)
    expect(exhibitions.some((next) => next.slug === item.next && next !== item)).toBe(true)
    const works = [programme.centrepiece, ...programme.chapters.flatMap((c) => c.works)]
    if (programme.closing) works.push(programme.closing)
    expect(works).toHaveLength(filmCount(item.slug))
    for (const { film, note } of works) {
      expect(exhibitionForFilm(film.id)).toBe(item)
      expect(note.trim()).toBeTruthy()
      notes.add(note)
      ids.add(film.id)
    }
  }
  expect(notes.size).toBe(27)
  expect(ids.size).toBe(27)
})

it('keeps the Beyond the Frame chapters and film backlinks in sync', () => {
  const { centrepiece, chapters, closing } = programmes['beyond-the-frame']
  expect(centrepiece.film.id).toBe(335984)
  expect(chapters.map(({ id, works }) => [id, works.map(({ film }) => film.id)])).toEqual([
    ['light', [120467, 530915]],
    ['worlds', [157336, 87827]],
    ['colour', [843, 205017, 376047]],
  ])
  expect(closing?.film).toMatchObject({ id: 14784, premiere: 2006 })
  expect(filmCount('beyond-the-frame')).toBe(9)
  expect(exhibitionForFilm(693134)).toBeUndefined()
  expect(exhibitionForFilm(579974)).toBeUndefined()
})
