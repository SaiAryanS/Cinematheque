import { get, CatalogueError } from '../../data/films'
import { films, galleries } from '../atlas/content'
import { eras } from '../timeline/content'
import registry from '../directors/registry.json'
import exhibitions from '../museum/exhibitions/films.json'
import { label, rank, winner, sourceConflicts, type Candidate } from './evidence'
import { filmUrl } from './importer'
import { change, fullMetadata, read, type Identity, type Metadata } from './store'
import type { Film, Mode, Results } from '../../types/films'
export const museum = [
  ...Object.entries(exhibitions).map(([slug, records]) => ({
    name: slug,
    path: '/exhibitions/' + slug,
    films: Object.values(records),
  })),
  ...registry.map((d) => ({ name: d.name, path: '/directors/' + d.slug, films: d.films })),
  ...eras.map((e) => ({
    name: e.title,
    path: '/timeline#' + e.id,
    films: e.works.map(([id]) => films[id]),
  })),
  ...Object.entries(galleries).map(([slug, g]) => ({
    name: slug,
    path: '/atlas/' + slug,
    films: g.works.map(([id]) => films[id]),
  })),
]
type Match = number | 'review' | 'unmatched' | NonNullable<Identity['suggestion']>
const curated = new Map<number, Candidate>()
for (const group of museum)
  for (const c of group.films) {
    const record = curated.get(c.id) ?? films[c.id as keyof typeof films] ?? c
    const aliases = new Set([...(curated.get(c.id)?.alternateTitles ?? []), c.title])
    curated.set(c.id, { ...record, alternateTitles: [...aliases] })
  }
const byTitle = new Map<string, Candidate[]>()
for (const c of curated.values())
  for (const title of new Set([c.title, c.original, ...(c.alternateTitles ?? [])])) {
    if (!title) continue
    const key = label(title) + '@' + c.year
    byTitle.set(key, [...(byTitle.get(key) ?? []), c])
  }
export function museumChoice(f: Identity) {
  const choices = byTitle.get(label(f.title) + '@' + f.year) ?? []
  const id = winner(f, choices)
  return choices.find((c) => c.id === id)
}
export function exact(
  f: Identity,
  choices: { id: number; title: string; original?: string | null; year: number | null }[],
) {
  return choices.filter(
    (c) =>
      !!label(f.title) &&
      f.year !== null &&
      c.year === f.year &&
      [c.title, c.original].some((t) => t && label(t) === label(f.title)),
  )
}
export const search = (q: string, signal?: AbortSignal, year?: number) => {
  const params = new URLSearchParams({ query: q })
  if (year && year >= 1870 && year <= 2100) params.set('year', String(year))
  return get<Results>('films?' + params, signal)
}

// Reuse recently completed candidate pages within a catalogue mode. Never cache failures.
const pages = new Map<string, { expires: number; page: Results }>()
export async function candidatesFor(mode: Mode, q: string, signal: AbortSignal, year?: number) {
  const key = JSON.stringify([mode, q, year])
  const hit = pages.get(key)
  signal.throwIfAborted()
  if (hit && hit.expires > Date.now()) return hit.page
  const page = await search(q, signal, year)
  if (pages.size >= 100) pages.delete(pages.keys().next().value!)
  pages.set(key, { page, expires: Date.now() + 300000 })
  return page
}

function wait(ms: number, signal: AbortSignal) {
  signal.throwIfAborted()
  return new Promise<void>((ok, fail) => {
    const cancel = () => {
      clearTimeout(timer)
      fail(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', cancel)
      ok()
    }, ms)
    signal.addEventListener('abort', cancel, { once: true })
  })
}
let cooldown = 0
export async function retry<T>(load: () => Promise<T>, signal: AbortSignal) {
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted()
    while (cooldown > Date.now()) await wait(cooldown - Date.now(), signal)
    try {
      return await load()
    } catch (e) {
      signal.throwIfAborted()
      if (e instanceof CatalogueError && e.status === 429) {
        cooldown = Math.max(cooldown, Date.now() + (e.retryAfter || 30000))
      }
      if (
        attempt >= 2 ||
        !(
          e instanceof TypeError ||
          (e instanceof CatalogueError &&
            [429, 500, 502, 503, 504].includes(e.status) &&
            !['authentication', 'configuration'].includes(e.code ?? ''))
        )
      )
        throw e
      await wait(1000 * 2 ** attempt, signal)
    }
  }
}

// Older detail records predate synopsis storage. A null value means checked and absent.
export function completeMetadata(m?: Metadata) {
  return !!m?.enriched && m.synopsis !== undefined
}
export async function detail(id: number, signal?: AbortSignal) {
  const film = await get<Film>('films/' + id, signal)
  if (film.id !== id) throw Error('Unexpected film identifier')
  return film
}
export async function resolveFilm(mode: Mode, f: Identity, id: number, confirmed: boolean) {
  const cached = (await read(mode)).find(
    (r) => r.kind === 'meta' && r.id === id && completeMetadata(r),
  )
  const m = cached?.kind === 'meta' ? cached : fullMetadata(await detail(id))
  await change(
    mode,
    (rows) => {
      const old = rows.get(f.key)
      if (
        old?.kind !== 'film' ||
        old.added !== f.added ||
        old.tmdb !== f.tmdb ||
        old.title !== f.title ||
        old.year !== f.year
      )
        throw Error('Record changed')
      rows.set(m.key, m)
      rows.set(f.key, {
        ...old,
        tmdb: id,
        suggestion: undefined,
        status: confirmed ? 'confirmed' : 'automatic',
        failed: false,
      })
    },
    [f.key, m.key],
  )
}

export function counts(films: Identity[], meta: Map<number, Metadata>) {
  const result = {
    total: films.length,
    matched: 0,
    enriched: 0,
    pending: 0,
    review: 0,
    unmatched: 0,
    failed: 0,
  }
  for (const f of films) {
    if (f.tmdb) result.matched++
    if (f.tmdb && completeMetadata(meta.get(f.tmdb))) result.enriched++
    else if (f.failed) {
      result.failed++
      if (!f.tmdb && (f.status === 'review' || f.status === 'unmatched')) result[f.status]++
    } else if (!f.tmdb && (f.status === 'review' || f.status === 'unmatched')) result[f.status]++
    else result.pending++
  }
  return result
}
export function plan(
  films: Identity[],
  meta: Map<number, Metadata>,
  visible: Identity[],
  recent: string[],
  failedOnly = false,
) {
  const priority = new Map<string, number>()
  for (const key of [...visible.map((f) => f.key), ...recent.slice(0, 30)])
    if (!priority.has(key)) priority.set(key, priority.size)
  const rank = (f: Identity) =>
    priority.get(f.key) ?? priority.size + (f.liked ? 0 : f.saved ? 1 : 2)
  return films
    .filter((f) => {
      if (f.tmdb && completeMetadata(meta.get(f.tmdb))) return false
      if (failedOnly) return !!f.failed
      return !f.failed && (f.tmdb || f.status === 'pending')
    })
    .sort((a, b) => rank(a) - rank(b))
}

// Keep the in-flight requests scoped to one run. Persist only normalized details.
export async function enrich(
  mode: Mode,
  queue: Identity[],
  meta: Map<number, Metadata>,
  signal: AbortSignal,
  visible?: () => ReadonlySet<string>,
  attempt?: string,
) {
  const details = new Map<number, Promise<Film>>()
  let consecutiveFailures = 0
  const broadSearches = new Map<string, Promise<Results>>()
  const searches = new Map<string, Promise<Match>>()
  const complete = new Set([...meta.values()].filter(completeMetadata).map((m) => m.id))
  function lookup(id: number) {
    let task = details.get(id)
    if (!task) {
      task = retry(() => detail(id, signal), signal)
      details.set(id, task)
    }
    return task
  }
  const all = (await read(mode)).filter((r) => r.kind === 'film')
  let conflict = sourceConflicts([...all, ...queue])
  let indexed = queue.length
  const confirmed = new Map<string, Set<number>>()
  for (const row of all) {
    const url = filmUrl(row.uri)
    if (!url || !row.tmdb || row.status !== 'confirmed') continue
    const ids = confirmed.get(url) ?? new Set<number>()
    ids.add(row.tmdb)
    confirmed.set(url, ids)
  }
  async function identify(f: Identity): Promise<Match> {
    if (queue.length !== indexed) {
      conflict = sourceConflicts([...all, ...queue])
      indexed = queue.length
    }
    const verified = confirmed.get(filmUrl(f.uri) ?? '')
    if (verified) return verified.size === 1 ? [...verified][0]! : 'review'
    const local = mode === 'live' ? museumChoice(f) : undefined
    if (conflict(f)) {
      // For homonyms, only a matching film slug corroborates a distinctive museum title.
      const slug = filmUrl(f.uri)?.split('letterboxd.com/film/')[1]
      if (local && slug && label(f.title).length >= 10 && label(slug) === label(f.title))
        return local.id
      return 'review'
    }
    if (local) return local.id
    if (
      !f.year ||
      f.year < 1870 ||
      f.year > 2100 ||
      !label(f.title) ||
      f.title.length > 100 ||
      /[\p{Cc}]/u.test(f.title)
    )
      return 'review'
    const key = JSON.stringify([f.title.toLowerCase(), f.year, f.director, f.language])
    let task = searches.get(key)
    if (!task) {
      task = matchTitle(f)
      searches.set(key, task)
    }
    return task
  }
  async function matchTitle(f: Identity): Promise<Match> {
    const result = await retry(
      () => candidatesFor(mode, f.title, signal, f.year ?? undefined),
      signal,
    )
    const candidates = new Map<number, Candidate>(result.films.map((c) => [c.id, c]))
    async function choose(partial: boolean) {
      const ranked = rank(f, [...candidates.values()]).filter((r) => r.delta <= 1)
      const direct = ranked.filter((r) => r.exact && r.delta === 0)
      // Only inspect aliases when summaries do not settle the title, or credits can break a tie.
      const inspect = direct.length ? (f.director ? direct : []) : ranked
      for (const { c } of inspect.slice(0, 4)) {
        const film = await lookup(c.id)
        candidates.set(c.id, film)
      }
      if (inspect.length > 4) return
      return winner(f, [...candidates.values()], partial)
    }
    const first = await choose(result.pages > 1)
    if (first) return first
    if (
      mode === 'live' &&
      !rank(f, [...candidates.values()]).some((r) => r.exact && r.delta === 0)
    ) {
      const key = f.title.toLowerCase()
      let request = broadSearches.get(key)
      if (!request) {
        request = retry(() => candidatesFor(mode, f.title, signal), signal)
        broadSearches.set(key, request)
      }
      const broad = await request
      for (const c of broad.films) if (!candidates.has(c.id)) candidates.set(c.id, c)
      const id = await choose(broad.pages > 1 || result.pages > 1)
      if (id) return id
    }
    const [top, runner] = rank(f, [...candidates.values()])
    if (
      top?.exact &&
      top.delta === 1 &&
      !top.conflict &&
      (!runner || top.score - runner.score >= 16)
    )
      return { id: top.c.id, title: top.c.title, year: top.c.year }
    return candidates.size ? 'review' : 'unmatched'
  }
  async function process(f: Identity) {
    let id = f.tmdb
    async function save(patch: Partial<Identity>, m?: Metadata) {
      let saved = false
      await change(
        mode,
        (rows) => {
          signal.throwIfAborted()
          const current = rows.get(f.key)
          if (
            current?.kind !== 'film' ||
            current.added !== f.added ||
            current.tmdb !== id ||
            current.status !== f.status ||
            current.title !== f.title ||
            current.year !== f.year
          )
            return
          if (m) rows.set(m.key, m)
          rows.set(current.key, { ...current, ...patch, ...(attempt ? { attempt } : {}) })
          saved = true
        },
        m ? [f.key, m.key] : [f.key],
      )
      return saved
    }
    try {
      if (!id) {
        const result = await identify(f)
        if (typeof result !== 'number') {
          consecutiveFailures = 0
          await save(
            typeof result === 'string'
              ? { status: result, failed: false, suggestion: undefined }
              : { status: 'review', suggestion: result, failed: false },
          )
          return
        }
        if (
          !(await save({ tmdb: result, status: 'automatic', failed: false, suggestion: undefined }))
        )
          return
        id = result
        f = { ...f, tmdb: id, status: 'automatic' }
      }
      if (complete.has(id)) {
        if (f.failed) await save({ failed: false })
        return
      }
      const m = fullMetadata(await lookup(id))
      if (await save({ failed: false }, m)) {
        complete.add(id)
        details.delete(id)
      }
      consecutiveFailures = 0
    } catch (e) {
      signal.throwIfAborted()
      if (e instanceof DOMException) throw e
      await save({ failed: true })
      if (
        e instanceof CatalogueError &&
        (e.status < 400 ||
          e.status === 401 ||
          e.status === 403 ||
          ['authentication', 'configuration'].includes(e.code ?? ''))
      )
        throw e
      if (e instanceof CatalogueError && e.status === 429) throw e
      if (
        (e instanceof TypeError || (e instanceof CatalogueError && e.status >= 500)) &&
        ++consecutiveFailures >= 3
      )
        throw e
    }
  }
  let index = 0
  let previous: ReadonlySet<string> | undefined
  function next() {
    const keys = visible?.()
    if (keys && keys !== previous) {
      previous = keys
      const pending = queue.slice(index)
      const front = pending.filter((f) => keys.has(f.key))
      if (front.length) {
        let offset = index
        for (const film of front) queue[offset++] = film
        for (const film of pending) if (!keys.has(film.key)) queue[offset++] = film
      }
    }
    return queue[index++]!
  }
  async function worker() {
    while (index < queue.length) {
      signal.throwIfAborted()
      await process(next())
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, queue.length) }, worker))
}
