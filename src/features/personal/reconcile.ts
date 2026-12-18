import type { Mode } from '../../types/films'
import { filmUrl } from './importer'
import { label } from './evidence'
import { backup, change, type Identity, type Row } from './store'

function buckets(films: Identity[], key: (film: Identity) => string | undefined) {
  const index = new Map<string, Identity[]>()
  for (const f of films) {
    const k = key(f)
    if (!k) continue
    const list = index.get(k) ?? []
    list.push(f)
    index.set(k, list)
  }
  return [...index.values()].filter((group) => group.length > 1)
}
function preference(f: Identity) {
  return (f.status === 'confirmed' ? 8 : f.tmdb ? 4 : 0) + (f.manual ? 2 : 0) + (f.uri ? 1 : 0)
}
export function groups(rows: Row[]) {
  const films = rows.filter((r) => r.kind === 'film')
  const collections = rows.filter((r) => r.kind === 'collection')
  const meta = new Map(rows.filter((r) => r.kind === 'meta').map((r) => [r.id, r]))
  const used = new Set<string>()
  const result: Group[] = []
  function collect(key: (f: Identity) => string | undefined, evidence: string, strong: boolean) {
    for (const members of buckets(
      films.filter((f) => !used.has(f.key)),
      key,
    )) {
      members.sort(
        (a, b) => preference(b) - preference(a) || a.added - b.added || a.key.localeCompare(b.key),
      )
      const keys = new Set(members.map((f) => f.key))
      const issues: string[] = []
      const distinct = (field: (f: Identity) => unknown) =>
        new Set(members.map(field).filter((v) => v !== undefined && v !== null && v !== '')).size >
        1
      const different = distinct((f) => f.tmdb && String(f.tmdb))
      if (different) issues.push('Different TMDB IDs. Correct the mapping first.')
      const titles = new Set(members.map((f) => label(f.title)))
      const languages = (f: Identity) => f.language?.trim().toLowerCase()
      if (
        (titles.size > 1 && members.some((f) => !f.tmdb || !meta.has(f.tmdb))) ||
        distinct((f) => f.year) ||
        distinct(languages) ||
        distinct((f) => f.director && label(f.director))
      )
        issues.push('Different film labels or credits')
      if (
        members.some((f) => {
          const m = f.tmdb ? meta.get(f.tmdb) : undefined
          return (
            m &&
            ((m.year && f.year && m.year !== f.year) ||
              ![m.title, m.original].some((t) => t && label(t) === label(f.title)) ||
              (languages(f)?.length === 2 && m.language && languages(f) !== m.language) ||
              (f.director &&
                m.directors?.length &&
                !m.directors.some((d) => label(d.name) === label(f.director!))))
          )
        })
      )
        issues.push('Cached metadata differs from the import')
      const verified = strong && !issues.length
      // Source URLs are retained as import aliases. Personal choices affect merge eligibility only.
      if (distinct((f) => f.rating)) issues.push('Different ratings')
      if (distinct((f) => f.review)) issues.push('Different reviews')
      const overlap = collections.find((c) => {
        const items = c.items.filter((i) => keys.has(i.film))
        return (
          items.length > 1 && new Set(items.map((i) => JSON.stringify({ ...i, film: '' }))).size > 1
        )
      })
      if (overlap)
        issues.push(
          'Separate notes or placements in “' + overlap.title + '”. Review that exhibition first.',
        )
      for (const k of keys) used.add(k)
      result.push({
        members,
        evidence,
        issues,
        verified,
        bulk: verified && !issues.length,
        blocked: different || !!overlap,
      })
    }
  }
  // Never infer a transitive identity from a weak label. Recompute after each transaction.
  collect((f) => (f.tmdb ? String(f.tmdb) : undefined), 'Shared TMDB ID', true)
  collect((f) => filmUrl(f.uri), 'Equivalent Letterboxd film link', true)
  collect(
    (f) => (f.year && label(f.title) ? label(f.title) + '@' + f.year : undefined),
    'Shared title and year only',
    false,
  )
  return result
}
export interface Group {
  members: Identity[]
  evidence: string
  issues: string[]
  verified: boolean
  bulk: boolean
  blocked: boolean
}
function consolidate(rows: Map<string, Row>, members: Identity[]) {
  const main = members[0]!
  const keys = new Set(members.map((f) => f.key))
  const ref = (key: string) => (keys.has(key) ? main.key : key)
  const mapped =
    members.find((f) => f.tmdb && f.status === 'confirmed') ?? members.find((f) => f.tmdb)
  const merged = [...(main.merged ?? [])]
  for (const f of members.slice(1)) {
    const { key, title, year, uri, rating, review } = f
    merged.push({ key, title, year, uri, rating, review }, ...(f.merged ?? []))
    rows.delete(key)
  }
  rows.set(main.key, {
    ...main,
    merged,
    manual: true,
    updated: Date.now(),
    uri: members.find((f) => f.uri)?.uri,
    year: members.find((f) => f.year)?.year ?? null,
    director: members.find((f) => f.director)?.director,
    language: members.find((f) => f.language)?.language,
    tmdb: mapped?.tmdb,
    status: mapped?.status ?? main.status,
    failed: mapped?.failed ?? false,
    suggestion: mapped ? undefined : main.suggestion,
    watched: members.some((f) => f.watched),
    liked: members.some((f) => f.liked),
    saved: members.some((f) => f.saved),
    rating: members.find((f) => f.rating)?.rating,
    review: members.find((f) => f.review)?.review,
  })
  for (const r of rows.values()) {
    if ((r.kind === 'annual' || r.kind === 'diary') && r.film !== ref(r.film))
      rows.set(r.key, { ...r, film: main.key })
    if (r.kind !== 'collection') continue
    const links = [
      r.cover,
      r.featured,
      r.opener,
      r.finale,
      ...(r.montage ?? []),
      ...r.items.map((i) => i.film),
    ]
    if (!links.some((k) => k && ref(k) !== k)) continue
    let inserted = false
    const items = r.items.flatMap((i) => {
      if (!keys.has(i.film)) return [i]
      if (inserted) return []
      inserted = true
      return [{ ...i, film: main.key }]
    })
    rows.set(r.key, {
      ...r,
      items,
      cover: r.cover && ref(r.cover),
      featured: r.featured && ref(r.featured),
      opener: r.opener && ref(r.opener),
      finale: r.finale && ref(r.finale),
      montage: r.montage && [...new Set(r.montage.map(ref))],
    })
  }
}
export async function reconcile(
  mode: Mode,
  snapshot: Row[],
  selected: Group[],
  individual = false,
) {
  if (
    !selected.length ||
    selected.some((g) => g.blocked || (!g.bulk && (!individual || selected.length !== 1)))
  )
    throw Error('Review required')
  await change(
    mode,
    (rows) => {
      if (
        rows.size !== snapshot.length ||
        snapshot.some((r) => JSON.stringify(rows.get(r.key)) !== JSON.stringify(r))
      )
        throw Error('Archive changed')
      for (const g of selected) consolidate(rows, g.members)
      backup.parse({ schema: 1, exported: new Date().toISOString(), records: [...rows.values()] })
    },
    undefined,
    'save',
  )
}
