import { it, expect } from 'vitest'
import { exhibitions, exhibitionForFilm } from '../../src/features/museum/content'
import { programmes } from '../../src/features/museum/exhibitions/programme'
import films from '../../src/features/museum/exhibitions/films.json'

it('pairs all 24 references with distinct notes and navigable chapters', () => {
  const notes = new Set<string>()
  const ids = new Set<number>()
  for (const item of exhibitions) {
    const programme = programmes[item.slug]
    expect(programme.centrepiece.film).toEqual(films[item.slug].featured)
    expect(new Set(programme.chapters.map((c) => c.id)).size).toBe(3)
    expect(exhibitions.some((next) => next.slug === item.next && next !== item)).toBe(true)
    const works = [programme.centrepiece, ...programme.chapters.flatMap((c) => c.works)]
    expect(works).toHaveLength(8)
    for (const { film, note } of works) {
      expect(exhibitionForFilm(film.id)).toBe(item)
      expect(note.trim()).toBeTruthy()
      notes.add(note)
      ids.add(film.id)
    }
  }
  expect(notes.size).toBe(24)
  expect(ids.size).toBe(24)
})
