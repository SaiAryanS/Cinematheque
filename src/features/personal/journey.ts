import { label } from './evidence'
import { museum } from './match'
import { regions, regionPath } from '../atlas/regions'
import { galleries, films } from '../atlas/content'
import { exhibitions } from '../museum/content'
import registry from '../directors/registry.json'
import { eras } from '../timeline/content'
import type { Identity, Metadata } from './store'
import type { Mode } from '../../types/films'

const byPath = new Map(museum.map((c) => [c.path, c]))
const uniqueIds = new Set(museum.flatMap((c) => c.films.map((f) => f.id)))
export function journey(watched: Identity[], meta: Map<number, Metadata>, mode: Mode) {
  const ids = new Set<number>()
  const pendingIds = new Set<number>()
  const pendingTitles = new Set<string>()
  let unresolved = 0
  for (const f of watched) {
    if (
      mode === 'live' &&
      f.tmdb &&
      (f.status === 'confirmed' || (f.status === 'automatic' && meta.get(f.tmdb)?.enriched))
    )
      ids.add(f.tmdb)
    else {
      unresolved++
      if (mode !== 'live') continue
      if (f.tmdb) pendingIds.add(f.tmdb)
      else {
        if (f.suggestion) pendingIds.add(f.suggestion.id)
        if (f.year && label(f.title)) pendingTitles.add(label(f.title) + '@' + f.year)
      }
    }
  }
  function measure(path: string) {
    const works: readonly { id: number; title: string; year: number | null }[] =
      byPath.get(path)!.films
    const remaining = works.filter((f) => !ids.has(f.id)).map((f) => {
      const record = films[f.id as keyof typeof films]
      const pending = pendingIds.has(f.id) || [f.title, record?.title, record?.original].some(
        (title) => title && pendingTitles.has(label(title) + '@' + f.year),
      )
      return { ...f, pending }
    })
    const total = works.length
    return {
      path,
      total,
      remaining,
      count: total - remaining.length,
      complete: remaining.length === 0,
    }
  }
  const shows = exhibitions.map((e) => ({
    ...measure('/exhibitions/' + e.slug),
    name: e.title,
    src: e.src,
  }))
  const directors = registry.map((d) => ({
    ...measure('/directors/' + d.slug),
    name: d.name,
    profile: d.profile,
  }))
  const history = eras.map((e) => ({
    ...measure('/timeline#' + e.id),
    name: e.title,
    period: e.start + ' – ' + (e.end ?? 'Present'),
  }))
  const places = regions.map((r) => {
    const g = galleries[r.slug]
    const hero = films[g.works[g.hero]![0]]
    return { ...measure(regionPath(r.slug)), name: r.name, subtitle: r.title, art: hero.backdrop }
  })
  return {
    shows,
    directors,
    history,
    places,
    known: [...uniqueIds].filter((id) => ids.has(id)).length,
    total: uniqueIds.size,
    unresolved,
  }
}
export type Journey = ReturnType<typeof journey>
export type Progress = Pick<
  Journey['shows'][number],
  'count' | 'total' | 'remaining' | 'complete' | 'path'
>
