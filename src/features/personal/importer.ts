import type { Row, Identity } from './store'
export const normal = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
// Keep case-sensitive short codes separate from slugs and member activity links.
export function filmUrl(value?: string) {
  if (!value) return undefined
  const parts =
    /^(?:https?:\/\/)?(?:www\.)?(letterboxd\.com|boxd\.it)\/([^?#]+?)(?:[?#].*)?$/i.exec(
      value.trim(),
    )
  if (!parts) return undefined
  const host = parts[1]!.toLowerCase()
  const path = parts[2]!.replace(/\/+$/, '').replace(/%([\da-f]{2})/gi, (_, hex: string) => {
    const char = String.fromCharCode(parseInt(hex, 16))
    return /[\w-]/.test(char) ? char : '%' + hex.toUpperCase()
  })
  if (host === 'boxd.it') return /^[\w-]+$/.test(path) ? host + '/' + path : undefined
  return /^film\/(?:[\w-]|%[\dA-F]{2})+$/.test(path) ? host + '/' + path : undefined
}
function activityUrl(value?: string) {
  if (!value) return undefined
  const path =
    /^(?:https?:\/\/)?(?:www\.)?letterboxd\.com\/([^/?#]+\/film\/[^/?#]+(?:\/\d+)?)\/?(?:[?#].*)?$/i.exec(
      value,
    )?.[1]
  return path ? 'https://letterboxd.com/' + path : filmUrl(value)
}
export function csv(text: string) {
  const rows: string[][] = []
  let row: string[] = [],
    value = '',
    quoted = false
  text = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"'
        i++
      } else quoted = !quoted
    } else if (!quoted && c === ',') {
      row.push(value)
      value = ''
    } else if (!quoted && (c === '\r' || c === '\n')) {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(value)
      rows.push(row)
      row = []
      value = ''
    } else value += c
  }
  if (quoted) throw Error('Unclosed quotation mark')
  if (value || row.length) rows.push([...row, value])
  return rows
}
export interface Source {
  path: string
  text: string
}
// Diagnostics only. Matching names can also belong to unrelated films.
export function possibleDuplicates(films: Identity[]) {
  const titleYears = new Map<string, number>(),
    ids = new Map<number, number>()
  for (const f of films) {
    if (f.tmdb) ids.set(f.tmdb, (ids.get(f.tmdb) ?? 0) + 1)
    if (f.year && normal(f.title)) {
      const k = normal(f.title) + '@' + f.year
      titleYears.set(k, (titleYears.get(k) ?? 0) + 1)
    }
  }
  const shared = (counts: Iterable<number>) => Array.from(counts).filter((n) => n > 1).length
  return { titles: shared(titleYears.values()), ids: shared(ids.values()) }
}
export function ingest(files: Source[], records: Map<string, Row>) {
  const stats = { added: 0, updated: 0, duplicate: 0, skipped: 0, invalid: 0 },
    now = Date.now()
  const put = (r: Row) => {
    const old = records.get(r.key)
    if (old?.manual) {
      stats.skipped++
      return
    }
    const next = { ...old, ...r } as Row
    if (old && JSON.stringify({ ...next, updated: 0 }) === JSON.stringify({ ...old, updated: 0 })) {
      stats.duplicate++
      return
    }
    records.set(r.key, next)
    stats[old ? 'updated' : 'added']++
  }
  // A film URL in watched.csv can identify a diary row whose URI points to a member entry.
  const aliases = new Map<string, Set<string>>()
  const byUri = new Map<string, string>()
  function index(f: Pick<Identity, 'title' | 'year' | 'uri'>, key: string) {
    const url = filmUrl(f.uri)
    if (url && !byUri.has(url)) byUri.set(url, key)
    if (!f.year) return
    const k = normal(f.title) + '@' + f.year
    const ids = aliases.get(k) ?? new Set()
    ids.add(key)
    aliases.set(k, ids)
  }
  const redirected = new Map<string, string>()
  function remember(f: Identity) {
    index(f, f.key)
    for (const old of f.merged ?? []) {
      index(old, f.key)
      redirected.set(old.key, f.key)
    }
  }
  for (const r of records.values()) if (r.kind === 'film') remember(r)
  const priority = (f: Source) =>
    /watched\.csv$/i.test(f.path)
      ? 0
      : /diary\.csv$/i.test(f.path)
        ? 2
        : /reviews\.csv$/i.test(f.path)
          ? 3
          : /ratings\.csv$/i.test(f.path)
            ? 4
            : 1
  const viewings = new Map<string, Extract<Row, { kind: 'diary' }>[]>()
  for (const r of records.values())
    if (r.kind === 'diary') {
      const prefix = 'diary:' + r.film + ':' + r.date
      const parent = records.get(r.film)
      if (
        r.key.startsWith(prefix + ':') ||
        (parent?.kind === 'film' &&
          parent.merged?.some((old) => r.key.startsWith('diary:' + old.key + ':' + r.date + ':')))
      ) {
        const list = viewings.get(prefix) ?? []
        list.push(r)
        viewings.set(prefix, list)
      }
    }
  for (const file of [...files].sort(
    (a, b) => priority(a) - priority(b) || a.path.localeCompare(b.path),
  )) {
    const path = file.path.toLowerCase(),
      base = path
        .split('/')
        .pop()!
        .replace(/\.csv$/, '')
    if (/(^|\/)(deleted|orphaned|comments)(\/|\.|$)/.test(path)) {
      stats.skipped++
      continue
    }
    let lines: string[][]
    try {
      lines = csv(file.text)
    } catch {
      stats.invalid++
      continue
    }
    const list = path.includes('lists/') || lines[0]?.[0]?.startsWith('Letterboxd list export'),
      liked = (path.includes('likes/') && base === 'films') || base === 'likes'
    if (
      !list &&
      !liked &&
      !['watched', 'ratings', 'diary', 'reviews', 'watchlist', 'profile'].includes(base)
    ) {
      stats.skipped++
      continue
    }
    let title = base,
      description = ''
    if (list) {
      const meta = lines.findIndex((row) => row.includes('Description'))
      if (meta >= 0) {
        title = lines[meta + 1]?.[lines[meta]!.indexOf('Name')] || title
        description = lines[meta + 1]?.[lines[meta]!.indexOf('Description')] || ''
      }
      lines = lines.slice(lines.findIndex((row) => row.includes('Position')))
    }
    const headers = (lines.shift() ?? []).map(normal),
      items: { film: string; note: string }[] = [],
      occ = new Map<string, number>(),
      used = new Set<string>()
    for (const line of lines) {
      if (!line.some(Boolean)) continue
      if (line.length !== headers.length) {
        stats.invalid++
        continue
      }
      const get = (...names: string[]) =>
        names.map((n) => line[headers.indexOf(n)]?.trim()).find(Boolean) || ''
      if (base === 'profile') {
        const name = get('display name', 'given name', 'username')
        if (name) put({ kind: 'profile', key: 'profile:me', updated: now, name })
        continue
      }
      const name = get('name', 'title', 'film'),
        y = get('year', 'release year'),
        year = /^\d{4}$/.test(y) ? Number(y) : null
      const raw = get('letterboxd uri', 'uri', 'url'),
        filmUri = filmUrl(raw)
      const activity = base === 'diary' || base === 'reviews'
      // Short diary/review links can point to a viewing rather than a film.
      const memberUri = activity && !filmUri ? activityUrl(raw) : undefined
      const shortEntry =
        activity && filmUri?.startsWith('boxd.it/') && !byUri.has(filmUri) ? filmUri : undefined
      const uri = shortEntry ? undefined : filmUri
      const sourceUri = memberUri ?? shortEntry
      if (!name || (!uri && (!year || !normal(name)))) {
        stats.invalid++
        continue
      }
      const alias = normal(name) + '@' + year,
        known = aliases.get(alias)
      const fallback = known?.size === 1 ? [...known][0] : undefined
      const prior = fallback ? records.get(fallback) : undefined
      const key = uri
          ? (byUri.get(uri) ??
            (prior?.kind === 'film' && !prior.uri && !prior.key.startsWith('film:tmdb:')
              ? prior.key
              : 'film:' + uri))
          : (redirected.get('film:' + alias) ?? fallback ?? 'film:' + alias),
        old = records.get(key)
      const score = get('rating'),
        rating = Number(score)
      if (
        score &&
        (!Number.isFinite(rating) || rating < 0.5 || rating > 5 || !Number.isInteger(rating * 2))
      ) {
        stats.invalid++
        continue
      }
      const date = get('watched date'),
        review = get('review')
      if (
        date &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          !Number.isFinite(Date.parse(date)) ||
          new Date(date).toISOString().slice(0, 10) !== date)
      ) {
        stats.invalid++
        continue
      }
      const r: Identity = {
        kind: 'film',
        key,
        title: old?.kind === 'film' ? old.title : name,
        year: (old?.kind === 'film' ? old.year : null) ?? year,
        ...(uri ? { uri: old?.kind === 'film' ? (old.uri ?? uri) : uri } : {}),
        ...(get('director') ? { director: get('director') } : {}),
        ...(get('original language') ? { language: get('original language') } : {}),
        added: old?.kind === 'film' ? old.added : now,
        updated: now,
        status: old?.kind === 'film' ? old.status : 'pending',
      }
      if (['watched', 'diary', 'ratings', 'reviews'].includes(base)) r.watched = true
      if (score && (base === 'ratings' || old?.kind !== 'film' || old.rating === undefined))
        r.rating = rating
      if (base === 'reviews' && review && (old?.kind !== 'film' || !old.review)) r.review = review
      if (base === 'watchlist') r.saved = true
      if (liked) r.liked = true
      put(r)
      const stored = records.get(r.key)
      if (stored?.kind === 'film') remember(stored)
      if (activity && date) {
        const prefix = 'diary:' + key + ':' + date,
          n = (occ.get(prefix) ?? 0) + 1
        occ.set(prefix, n)
        const rewatch = /^(yes|true|1)$/i.test(get('rewatch'))
        const priorRows = viewings.get(prefix) ?? []
        const available = priorRows.filter((v) => !used.has(v.key))
        const linkField = base === 'reviews' ? 'reviewUri' : 'sourceUri'
        const linked =
          sourceUri &&
          (available.find(
            (v) => activityUrl(v[linkField]) === sourceUri && v.key === prefix + ':' + n,
          ) ||
            available.find((v) => activityUrl(v[linkField]) === sourceUri) ||
            available.find(
              (v) =>
                !v[linkField] &&
                (activityUrl(v.sourceUri) === sourceUri || activityUrl(v.reviewUri) === sourceUri),
            ))
        const consistent = available.filter(
          (v) =>
            (!v[linkField] || !sourceUri || activityUrl(v[linkField]) === sourceUri) &&
            (!score || !v.rating || v.rating === rating) &&
            (!headers.includes('rewatch') || v.rewatch === rewatch),
        )
        // Reviews often cover only a subset of a day's screenings.
        const existing =
          linked ||
          consistent.find((v) => v.key === prefix + ':' + n) ||
          consistent[0] ||
          available.find((v) => v.key === prefix + ':' + n && (!sourceUri || !v[linkField]))
        let entryKey = existing?.key ?? prefix + ':' + n
        if (!existing) {
          let next = n
          while (records.has(entryKey)) entryKey = prefix + ':' + ++next
        }
        used.add(entryKey)
        put({
          kind: 'diary',
          key: entryKey,
          film: key,
          date,
          rewatch: headers.includes('rewatch') ? rewatch : (existing?.rewatch ?? false),
          updated: now,
          ...(sourceUri ? { [linkField]: sourceUri } : {}),
          ...(score ? { rating } : {}),
          ...(review ? { review } : {}),
        })
        const saved = records.get(entryKey)
        if (saved?.kind === 'diary')
          viewings.set(prefix, [...priorRows.filter((v) => v.key !== entryKey), saved])
      }
      if (list) {
        const note = get('description', 'notes')
        const prior = items.find((i) => i.film === key)
        if (!prior) items.push({ film: key, note })
        else if (note && prior.note !== note)
          prior.note = [prior.note, note].filter(Boolean).join('\n\n')
      }
    }
    if (list && items.length) {
      const key = 'collection:list:' + title,
        old = records.get(key)
      put({
        kind: 'collection',
        key,
        title,
        subtitle: '',
        description,
        items,
        created: old?.kind === 'collection' ? old.created : now,
        updated: now,
      })
    }
  }
  return stats
}
