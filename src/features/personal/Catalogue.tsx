import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import {
  ChevronDown,
  Ellipsis,
  Grid2X2,
  Heart,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import type { Mode, Summary } from '../../types/films'
import { change, type Identity, type Entry, type Metadata, type Row } from './store'
import { completeMetadata, resolveFilm, search } from './match'
import { prioritise } from './queue'
import { CatalogueStatus } from './CatalogueStatus'
import { Editor } from './Editor'
import { Poster } from './Picture'
import './catalogue.css'
function Resolver({ f, mode }: { f: Identity; mode: Mode }) {
  const [query, set] = useState(f.title),
    [options, list] = useState<Summary[]>([]),
    [msg, say] = useState('')
  if (f.key.startsWith('film:tmdb:')) return null
  return (
    <details>
      <summary>Film mapping · {f.status}</summary>
      {f.tmdb && (
        <p>
          Current match · <Link to={'/films/' + f.tmdb}>TMDB {f.tmdb}</Link>
        </p>
      )}
      {f.suggestion && (
        <p>
          Different release year ·{' '}
          <Link to={'/films/' + f.suggestion.id}>
            {f.suggestion.title} ({f.suggestion.year}) ↗
          </Link>
          <button
            onClick={() =>
              resolveFilm(mode, f, f.suggestion!.id, true)
                .then(() => say('Mapping confirmed.'))
                .catch(() => say('Could not confirm.'))
            }
          >
            Confirm this version
          </button>
        </p>
      )}
      <p>Searching transmits the title to the catalogue service.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            const r = await search(query)
            list(r.films)
            say(
              r.films.length
                ? 'Inspect the year and original title before confirming.'
                : 'No matches. Try another spelling.',
            )
          } catch {
            say('Search unavailable. Try again.')
          }
        }}
      >
        <input aria-label="Search TMDB title" value={query} onChange={(e) => set(e.target.value)} />
        <button>Search</button>
      </form>
      {options.map((o) => (
        <button
          key={o.id}
          onClick={async () => {
            try {
              await resolveFilm(mode, f, o.id, true)
              list([])
              say('Mapping confirmed.')
            } catch {
              say('Could not confirm this film.')
            }
          }}
        >
          {o.title} · {o.year} · {o.original}
        </button>
      ))}
      {f.tmdb && f.status === 'automatic' && (
        <button
          onClick={() =>
            resolveFilm(mode, f, f.tmdb!, true)
              .then(() => say('Confirmed.'))
              .catch(() => say('Could not confirm.'))
          }
        >
          Confirm current match
        </button>
      )}
      <p role="status">{msg}</p>
    </details>
  )
}

type Filters = Record<string, string>
type Density = 'Compact' | 'Comfortable' | 'Large'
type Visit = { filters: Filters; sort: string; limit: number; scroll: number; advanced: boolean }
const visits = new Map<string, Visit>()
const densityKey = (mode: Mode) => 'cinematheque.' + mode + '.density'
const bands = ['Under 90 min', '90–120 min', '120–150 min', 'Over 150 min']
const statusOf = (f: Identity, m?: Metadata) =>
  f.failed && !completeMetadata(m) ? 'failed' : f.status
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
const numberOf = (films: Identity[]) => new Set(films.map((f) => f.tmdb ?? f.key)).size
function metadataValues(f: Identity, m?: Metadata): Record<string, string[]> {
  const year = f.year ?? m?.year
  const time = m?.runtime
  return {
    Genre: m?.genres ?? [],
    Director: m?.directors?.map((d) => d.name) ?? [],
    Country: m?.countries ?? [],
    Language: m?.language ? [m.language] : [],
    Year: year ? [String(year)] : [],
    Decade: year ? [Math.floor(year / 10) * 10 + 's'] : [],
    Rating: [f.rating ? String(f.rating) : 'Unrated'],
    Status: [statusOf(f, m)],
    Runtime: time ? [bands[time < 90 ? 0 : time < 120 ? 1 : time <= 150 ? 2 : 3]!] : [],
    Watched: [f.watched ? 'Watched' : 'Unwatched'],
    Liked: [f.liked ? 'Liked' : 'Not liked'],
  }
}
function Choice({
  label,
  value,
  options,
  onSelect,
  all,
  searchable = false,
}: {
  label: string
  value: string
  options: string[]
  onSelect: (v: string) => void
  all?: string
  searchable?: boolean
}) {
  const [term, setTerm] = useState('')
  const matches = term
    ? options.filter((v) => v === value || v.toLowerCase().includes(term.toLowerCase()))
    : options
  return (
    <div className="shelf-choice">
      {searchable && options.length > 12 && (
        <input
          type="search"
          aria-label={'Search ' + label}
          placeholder={'Find ' + label.toLowerCase()}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      )}
      <label>
        <span>{label}</span>
        <select
          aria-label={label}
          value={value}
          onChange={(e) => {
            onSelect(e.target.value)
            setTerm('')
          }}
        >
          {all !== undefined && <option value="">{all}</option>}
          {value && !matches.includes(value) && <option value={value}>{value}</option>}
          {matches.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" size={15} />
      </label>
    </div>
  )
}
export function RecordDialog({ children, close }: { children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="record-title"
      className="paper shelf-dialog"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div>
        <button aria-label="Close dialog" className="shelf-close" onClick={close}>
          <X size={22} />
        </button>
        {children}
      </div>
    </dialog>
  )
}
export function Catalogue({
  mode,
  watchlist,
  films,
  rows,
  meta,
  diary,
  begin,
}: {
  mode: Mode
  watchlist: boolean
  films: Identity[]
  rows: Row[]
  meta: Map<number, Metadata>
  diary: Entry[]
  begin: (retryOnly: boolean, priority: Identity[]) => void
}) {
  const location = useLocation()
  const destination = location.state as {
    record?: string
    review?: boolean
    undated?: boolean
    country?: string
    language?: string
    decade?: string
    rating?: string
  } | null
  const visitKey = mode + location.key + location.pathname
  const [previous] = useState(() => visits.get(visitKey))
  const [filters, setFilters] = useState<Filters>(() => {
    if (previous) return previous.filters
    const initial: Filters = {}
    if (destination?.review || destination?.record) initial.Watched = 'All films'
    if (destination?.country) initial.Country = destination.country
    if (destination?.language) initial.Language = destination.language
    if (destination?.decade) initial.Decade = destination.decade
    if (destination?.rating) initial.Rating = destination.rating
    if (destination?.undated) initial.History = 'No viewing date'
    if (destination?.review) initial.Status = 'review'
    return initial
  })
  const [query, type] = useState(filters.Search ?? '')
  const [sort, order] = useState(previous?.sort ?? (watchlist ? 'Recently added' : 'Title'))
  const [advanced, expand] = useState(previous?.advanced ?? false)
  const [limit, more] = useState(previous?.limit ?? 36)
  const [dialog, open] = useState<{ key: string; pick: boolean } | null>(() =>
    destination?.record && !previous ? { key: destination.record, pick: false } : null,
  )
  const [notice, say] = useState('')
  const [density, resize] = useState<Density>(() => {
    try {
      const stored = localStorage.getItem(densityKey(mode))
      if (stored === 'Large' || stored === 'Compact') return stored
    } catch {
      /* Use the session default. */
    }
    return 'Comfortable'
  })
  const grid = rows.find((r) => r.kind === 'profile')?.view !== 'list'
  const restored = useRef(false)
  useLayoutEffect(() => {
    if (previous && !restored.current && films.length) {
      restored.current = true
      window.scrollTo({ top: previous.scroll, behavior: 'instant' })
    }
  }, [previous, films.length])
  function remember() {
    if (visits.size >= 24) visits.delete(visits.keys().next().value!)
    visits.set(visitKey, { filters, sort, advanced, limit, scroll: window.scrollY })
  }
  function update(k: string, v: string) {
    setFilters((old) => ({ ...old, [k]: v }))
    more(36)
    if (k === 'Search') type(v)
  }
  useEffect(() => {
    if (query === (filters.Search ?? '')) return
    const timer = setTimeout(() => {
      setFilters((old) => ({ ...old, Search: query }))
      more(36)
    }, 220)
    return () => clearTimeout(timer)
  }, [query, filters.Search])
  const pool = useMemo(() => (watchlist ? films.filter((f) => f.saved) : films), [watchlist, films])
  const index = useMemo(() => {
    const dates = new Map<string, string[]>()
    for (const entry of diary) {
      const days = dates.get(entry.film) ?? []
      days.push(entry.date)
      dates.set(entry.film, days)
    }
    const dated = new Set(films.filter((f) => dates.has(f.key)).map((f) => f.tmdb ?? f.key))
    const choices = new Map<string, Set<string>>()
    const entries = pool.map((f) => {
      const m = meta.get(f.tmdb ?? 0)
      const fields = metadataValues(f, m)
      if (!dated.has(f.tmdb ?? f.key)) fields.History = ['No viewing date']
      for (const [k, values] of Object.entries(fields)) {
        const options = choices.get(k) ?? new Set<string>()
        for (const v of values) options.add(v)
        choices.set(k, options)
      }
      return {
        f,
        m,
        fields,
        dates: dates.get(f.key) ?? [],
        title: [f.title, m?.original, m?.title].join(' ').toLowerCase(),
      }
    })
    return {
      entries,
      choices: new Map(
        [...choices].map(([key, values]) => [key, [...values].sort(collator.compare)] as const),
      ),
    }
  }, [pool, meta, diary, films])
  const results = useMemo(() => {
    const conditions = Object.entries(filters).filter(([k, v]) => !!v && k !== 'Watched')
    const status = filters.Watched || (watchlist ? 'All films' : 'Watched')
    const selected = index.entries.filter((item) => {
      if (status !== 'All films' && !item.fields.Watched?.includes(status)) return false
      return conditions.every(([k, v]) =>
        k === 'Search'
          ? item.title.includes(v.trim().toLowerCase())
          : k === 'Date'
            ? item.dates.includes(v)
            : item.fields[k]?.includes(v),
      )
    })
    return selected.sort((a, b) => {
      const diff =
        sort === 'Rating'
          ? (b.f.rating ?? 0) - (a.f.rating ?? 0)
          : sort === 'Release date'
            ? (b.m?.releaseDate ?? String(b.f.year ?? '')).localeCompare(
                a.m?.releaseDate ?? String(a.f.year ?? ''),
              )
            : sort === 'Watched date'
              ? (b.dates[0] ?? '').localeCompare(a.dates[0] ?? '')
              : sort === 'Runtime'
                ? (b.m?.runtime ?? 0) - (a.m?.runtime ?? 0)
                : sort === 'Recently imported'
                  ? b.f.added - a.f.added
                  : sort === 'Recently added'
                    ? b.f.updated - a.f.updated
                    : 0
      return diff || a.f.title.localeCompare(b.f.title) || a.f.key.localeCompare(b.f.key)
    })
  }, [filters, index, sort, watchlist])
  const shown = results.slice(0, limit)
  const priorityKeys = JSON.stringify(shown.slice(0, 36).map((item) => item.f.key))
  useEffect(() => prioritise(mode, JSON.parse(priorityKeys) as string[]), [mode, priorityKeys])
  const active = Object.entries(filters).filter(([, v]) => v)
  function reset(review = false) {
    type('')
    setFilters(review ? { Watched: 'All films', Status: 'review' } : {})
    more(36)
  }
  function view(value: 'grid' | 'list') {
    void change(
      mode,
      (records) => {
        const p = records.get('profile:me')
        records.set('profile:me', {
          kind: 'profile',
          key: 'profile:me',
          name: p?.kind === 'profile' ? p.name : '',
          manual: true,
          updated: Date.now(),
          view: value,
        })
      },
      ['profile:me'],
    ).catch(() => say('Could not save view preference.'))
  }
  function choose(k: string, label = k, searchable = false) {
    const options =
      k === 'Watched'
        ? watchlist
          ? ['Watched', 'Unwatched']
          : ['All films', 'Unwatched']
        : (index.choices.get(k) ?? [])
    return (
      <Choice
        key={k}
        label={label}
        options={options}
        all={k === 'Watched' ? (watchlist ? 'All films' : 'Watched') : 'All'}
        value={filters[k] ?? ''}
        onSelect={(v) => update(k, v)}
        searchable={searchable}
      />
    )
  }
  const selected = dialog && films.find((f) => f.key === dialog.key)
  const record = selected ? meta.get(selected.tmdb ?? 0) : undefined
  function pick() {
    const eligible = results.filter(
      ({ f }) => f.key !== dialog?.key && (!selected?.tmdb || f.tmdb !== selected.tmdb),
    )
    const draw = eligible[Math.floor(Math.random() * eligible.length)]
    if (draw) open({ key: draw.f.key, pick: true })
  }
  const saved = useMemo(
    () =>
      new Map(
        (watchlist ? pool : []).map(
          (f) => [f.tmdb ?? f.key, meta.get(f.tmdb ?? 0)?.runtime] as const,
        ),
      ),
    [watchlist, pool, meta],
  )
  const known = [...saved.values()].filter((n): n is number => !!n)
  const minutes = known.reduce((sum, v) => sum + v, 0)
  const launch = (retryOnly: boolean) =>
    begin(
      retryOnly,
      shown.map((i) => i.f),
    )
  return (
    <section className="shelf paper">
      <header className="shelf-intro">
        <div>
          <p className="label">The Personal Archive / {watchlist ? '03' : '01'}</p>
          <h1>{watchlist ? 'Still to be seen.' : 'The Film Library.'}</h1>
          <p>
            {watchlist
              ? 'Some stories are waiting for their moment.'
              : 'A lifetime of stories, collected one frame at a time.'}
          </p>
        </div>
        {pool.length > 0 && (
          <div className="shelf-counts">
            {watchlist ? (
              <>
                <p>{saved.size} saved films</p>
                <p>
                  {known.length
                    ? 'Estimated ' +
                      Math.floor(minutes / 60) +
                      'h ' +
                      (minutes % 60) +
                      'm · ' +
                      known.length +
                      ' of ' +
                      saved.size +
                      ' runtimes known'
                    : 'Runtime unavailable'}
                </p>
                <button className="shelf-pick" disabled={!results.length} onClick={pick}>
                  Pick a film ↗
                </button>
              </>
            ) : (
              <>
                <p>
                  {numberOf(films.filter((f) => f.watched))} watched ·{' '}
                  {numberOf(films.filter((f) => f.rating))} rated ·{' '}
                  {numberOf(films.filter((f) => f.liked))} liked
                </p>
              </>
            )}
          </div>
        )}
      </header>
      <CatalogueStatus
        rows={rows}
        mode={mode}
        films={films}
        meta={meta}
        begin={launch}
        review={watchlist ? undefined : () => reset(true)}
      />
      <div className="shelf-tools">
        <label className="shelf-search">
          <Search aria-hidden="true" size={18} />
          <input
            type="search"
            aria-label="Search films"
            placeholder="Search films"
            value={query}
            onChange={(e) => type(e.target.value)}
          />
        </label>
        {choose('Genre')}
        {choose('Decade')}
        {choose('Rating')}
        {watchlist && index.choices.get('Runtime')?.length ? choose('Runtime') : null}
        <Choice
          label="Sort by"
          value={sort}
          onSelect={(v) => {
            order(v)
            more(36)
          }}
          options={[
            ...(watchlist ? ['Recently added'] : []),
            'Title',
            'Release date',
            'Watched date',
            'Rating',
            'Runtime',
            'Recently imported',
          ]}
        />
        <button
          className="shelf-advanced-button"
          aria-expanded={advanced}
          aria-controls="shelf-more"
          onClick={() => expand(!advanced)}
        >
          <SlidersHorizontal size={16} /> Filters
        </button>
      </div>
      <div id="shelf-more" hidden={!advanced} className="shelf-advanced">
        {advanced && (
          <>
            {choose('Year', 'Release year', true)}
            {choose('Director', 'Director', true)}
            {choose('Country', 'Production country', true)}
            {choose('Language', 'Original language', true)}
            <label className="shelf-date">
              Viewing date
              <input
                type="date"
                value={filters.Date ?? ''}
                onChange={(e) => update('Date', e.target.value)}
              />
            </label>
            {choose('Liked', 'Likes')}
            {choose('Status', 'Matching status')}
            {choose('Watched', 'Viewing status')}
          </>
        )}
      </div>
      {watchlist && sort === 'Recently added' && (
        <p className="shelf-hint">
          Recent order uses the last record update. Editing a saved film can move it up.
        </p>
      )}
      {active.length > 0 && (
        <div className="shelf-chips">
          {active.map(([k, v]) => (
            <button key={k} aria-label={'Clear ' + k + ' ' + v} onClick={() => update(k, '')}>
              {k} · {v} <X size={14} />
            </button>
          ))}
          <button onClick={() => reset()}>Reset all</button>
        </div>
      )}
      <div className="shelf-display">
        <span role="status">
          {results.length} {results.length === 1 ? 'film' : 'films'}
          {notice && ' · ' + notice}
        </span>
        {grid && (
          <Choice
            label="Density"
            options={['Compact', 'Comfortable', 'Large']}
            value={density}
            onSelect={(v) => {
              resize(v as Density)
              try {
                localStorage.setItem(densityKey(mode), v)
              } catch {
                say('Density saved for this visit only.')
              }
            }}
          />
        )}
        <button aria-label="Poster grid" aria-pressed={grid} onClick={() => view('grid')}>
          <Grid2X2 size={18} />
        </button>
        <button aria-label="List view" aria-pressed={!grid} onClick={() => view('list')}>
          <List size={19} />
        </button>
      </div>
      {!results.length ? (
        <div className="shelf-empty">
          <h2>
            {active.length
              ? 'No films match these filters.'
              : watchlist
                ? 'Your watchlist is waiting.'
                : 'No watched films yet.'}
          </h2>
          {active.length ? (
            <button onClick={() => reset()}>Reset filters</button>
          ) : (
            <>
              <Link to="/films">Explore the Film Archive →</Link>
              {!watchlist && <Link to="/archive/settings">Import a collection →</Link>}
            </>
          )}
        </div>
      ) : (
        <div
          className={grid ? 'shelf-grid' : 'shelf-list'}
          data-density={density}
          key={grid ? 'grid' : 'list'}
        >
          {shown.map(({ f, m, dates }) => {
            const issue =
              f.failed && !completeMetadata(m)
                ? 'Retry needed'
                : f.status === 'review'
                  ? 'Review match'
                  : !f.tmdb
                    ? f.status === 'pending'
                      ? 'Pending'
                      : 'Unmatched'
                    : ''
            const edit = () => open({ key: f.key, pick: false })
            const label = (
              <>
                <Poster
                  film={f}
                  m={m}
                  list={!grid}
                  slot={
                    grid
                      ? '(max-width: 540px) 42vw, (max-width: 900px) 26vw, min(17vw, 19rem)'
                      : undefined
                  }
                />
                <span className="shelf-name">
                  <strong>{f.title}</strong>
                  <small>
                    {[f.year ?? m?.year, f.rating ? '★ ' + f.rating : '']
                      .filter(Boolean)
                      .join(' · ')}{' '}
                    {f.liked && <Heart aria-label="Liked" size={13} fill="currentColor" />}
                  </small>
                </span>
              </>
            )
            return (
              <article key={f.key}>
                {f.tmdb ? (
                  <Link className="shelf-film" to={'/films/' + f.tmdb} onClick={remember}>
                    {label}
                  </Link>
                ) : (
                  <button className="shelf-film" onClick={edit}>
                    {label}
                  </button>
                )}
                {!grid && (
                  <div className="shelf-info">
                    {m?.directors?.map((d) => d.name).join(', ')}
                    <p>
                      {[m?.genres?.join(', '), m?.runtime ? m.runtime + ' min' : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                )}
                <p className="shelf-state">
                  {[
                    f.watched ? 'Watched' : 'Unwatched',
                    f.saved ? 'Saved' : '',
                    !grid ? dates[0] : '',
                    issue,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <button
                  className="shelf-edit"
                  aria-label={'Personal record for ' + f.title}
                  aria-haspopup="dialog"
                  onClick={edit}
                >
                  <Ellipsis size={19} />
                </button>
              </article>
            )
          })}
        </div>
      )}
      {limit < results.length && (
        <button className="shelf-load" onClick={() => more(limit + 36)}>
          Load more · {limit} of {results.length}
        </button>
      )}
      {selected && dialog && (
        <RecordDialog close={() => open(null)}>
          <p className="label">{dialog.pick ? 'A watchlist selection' : 'Personal record'}</p>
          <div className="shelf-selection">
            <Poster film={selected} m={record} />
            <div>
              <h2 id="record-title">{selected.title}</h2>
              <p>
                {[
                  selected.year ?? record?.year,
                  record?.runtime ? record.runtime + ' min' : '',
                  record?.directors?.map((d) => d.name).join(', '),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {selected.tmdb && (
                <Link to={'/films/' + selected.tmdb} onClick={remember}>
                  View film →
                </Link>
              )}
            </div>
          </div>
          {dialog.pick ? (
            <div className="shelf-draw">
              <button onClick={() => open({ key: selected.key, pick: false })}>
                Personal record
              </button>
              <button disabled={numberOf(results.map((i) => i.f)) < 2} onClick={pick}>
                Pick another ↗
              </button>
            </div>
          ) : (
            <>
              {watchlist && (
                <p>
                  Marking a film watched keeps it saved until you remove it. Diary entries are
                  preserved.
                </p>
              )}
              {!!selected.merged?.length && (
                <details>
                  <summary>Reconciled records · {selected.merged.length}</summary>
                  {selected.merged.map((old) => (
                    <p key={old.key}>
                      {old.title} ({old.year}) · {old.uri ?? old.key}
                      <br />
                      {old.rating ?? 'Unrated'} · {old.review || 'No review'}
                    </p>
                  ))}
                </details>
              )}
              <Editor expanded key={selected.key} mode={mode} film={selected} rows={rows} />
              <Resolver key={'match' + selected.key} mode={mode} f={selected} />
            </>
          )}
        </RecordDialog>
      )}
    </section>
  )
}
