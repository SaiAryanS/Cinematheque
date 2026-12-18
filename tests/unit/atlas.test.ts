import { expect, it } from 'vitest'
import { matchPath } from 'react-router'
import { atlasPath } from '../../src/app/routes'
import { galleries, films } from '../../src/features/atlas/content'
import { regions, regionPath } from '../../src/features/atlas/regions'
import { eras, landmarks, movements } from '../../src/features/timeline/content'
import registry from '../../src/features/directors/registry.json'

it('keeps the twelve deep links, reading paths and 74 verified selections intact', () => {
  expect(new Set(regions.map((r) => r.slug)).size).toBe(12)
  expect(Object.keys(galleries)).toHaveLength(12)
  const ids = regions.map(({ slug }) => {
    const g = galleries[slug]
    expect(matchPath(atlasPath, regionPath(slug))?.params.region).toBe(slug)
    expect(galleries[g.related]).toBeDefined()
    expect(g.related).not.toBe(slug)
    expect(g.era in movements || eras.some((e) => e.id === g.era)).toBe(true)
    expect(g.guests?.every((id) => registry.some((r) => r.id === id)) ?? true).toBe(true)
    expect(g.works).toHaveLength(slug === 'india' ? 8 : 6)
    expect(g.works[g.hero]).toBeDefined()
    expect(new Set(g.works.map(([id]) => id)).size).toBe(g.works.length)
    return g.works.map(([id, note]) => {
      const f = films[id]
      expect(f.id).toBe(id)
      expect(f.original).toBeTruthy()
      expect(f.directors.length).toBeGreaterThan(0)
      expect(f.directors.every((p) => p.id > 0 && p.name)).toBe(true)
      expect(f.poster && f.backdrop && note.trim()).toBeTruthy()
      return id
    })
  })
  expect(ids).toEqual([
    [5801, 158023, 12259, 29971, 26910, 45316, 253533, 894803],
    [548, 18148, 346, 14537, 12477, 129],
    [11423, 670, 290098, 491584, 496243, 705996],
    [9056, 11471, 11104, 11220, 843, 10775],
    [49982, 10404, 10997, 25538, 79, 2346],
    [147, 269, 499, 406, 194, 531428],
    [5156, 439, 422, 429, 11216, 637],
    [851, 1092, 947, 627, 71, 11798],
    [15, 238, 103, 680, 489, 545611],
    [234, 19, 832, 216, 144, 582],
    [43984, 49964, 30017, 30020, 21334, 60243],
    [29263, 666, 1391, 598, 25376, 426426],
  ])
  expect(new Set(ids.flat()).size).toBe(74)
  expect(films[158023]).toBe(landmarks[158023])
  expect(eras[2]?.works.some(([id]) => id === 158023)).toBe(true)
  expect(films[11798]).toMatchObject({ premiere: 2006, year: 2007 })
  expect(films[598].directors.map((p) => p.id)).toEqual([8557, 8559])
})
