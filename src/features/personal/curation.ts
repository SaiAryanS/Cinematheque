import type { Collection, Identity, Metadata } from './store'
export type Item = Collection['items'][number]
export type Chapter = NonNullable<Collection['chapters']>[number]
export type Catalogue = {
  films: Map<string, Identity>
  meta: Map<number, Metadata>
  matched: Map<number, Identity>
}
export type Update = (delta: Partial<Collection>) => void
export const themes = {
  classic: 'Classic Cinematheque',
  midnight: 'Midnight Screening',
  silver: 'The Silver Screen',
  faded: 'Faded Memories',
  auteur: 'The Auteur',
  celluloid: 'Celluloid',
}
export const layouts = {
  gallery: 'The Gallery',
  programme: 'The Film Programme',
  collection: 'The Collection',
}
export const covers = {
  poster: 'Film poster',
  backdrop: 'Film backdrop',
  type: 'Typography',
  montage: 'Poster composition',
}
export const path = '/archive/exhibitions'
export const route = (key: string, edit = false) =>
  path + '?' + new URLSearchParams({ [edit ? 'edit' : 'view']: key })
export function record(catalogue: Catalogue, key?: string) {
  const film = catalogue.films.get(key ?? '')
  const info = catalogue.meta.get(film?.tmdb ?? 0)
  return {
    film,
    info,
    title: film?.title ?? 'Film unavailable',
    year: film?.year ?? info?.year,
    watched: film?.watched || catalogue.matched.get(film?.tmdb ?? 0)?.watched,
  }
}
export function groups(c: Collection) {
  const chapters = c.chapters ?? []
  const byChapter = new Map(chapters.map((ch) => [ch.key, [] as Item[]]))
  const loose: Item[] = [],
    first: Item[] = [],
    last: Item[] = []
  for (const item of c.items) {
    if (item.film === c.opener) first.push(item)
    else if (item.film === c.finale) last.push(item)
    else (byChapter.get(item.chapter ?? '') ?? loose).push(item)
  }
  type Group = { title: string; items: Item[]; chapter?: Chapter }
  const sections: Group[] = []
  if (first.length) sections.push({ title: 'Opening film', items: first })
  for (const chapter of chapters)
    sections.push({
      chapter,
      title: chapter.title || 'Untitled chapter',
      items: byChapter.get(chapter.key)!,
    })
  if (loose.length || !chapters.length)
    sections.push({ title: chapters.length ? 'Unassigned' : 'Film selection', items: loose })
  if (last.length) sections.push({ title: 'Closing film', items: last })
  return sections
}
export function without(c: Collection, keys: Set<string>): Partial<Collection> {
  const keep = (key?: string) => (key && keys.has(key) ? undefined : key)
  const items = c.items.filter((i) => !keys.has(i.film))
  return {
    items,
    ready: !!items.length && c.ready,
    cover: keep(c.cover),
    featured: keep(c.featured),
    opener: keep(c.opener),
    finale: keep(c.finale),
    montage: c.montage?.filter((k) => !keys.has(k)),
  }
}
