import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useRequest } from '../../data/films'
import type { Mode, People, Profile, Results, Summary } from '../../types/films'
import { Label } from '../../shared/ui/Primitives'
import { Artwork, Save, type Collection } from '../films/Parts'
import { useRecords } from '../personal/store'
import { analyse } from '../personal/analysis'
import { preference } from '../personal/identity'
import {
  catalogueId,
  directedBy,
  directors,
  explore,
  filmmakers,
  journeys,
  museumFilm,
  startingFilms,
  type Edge,
  type Network,
} from './relationships'
import './connections.css'

type Stop = Pick<Summary, 'id' | 'title'>
type Visit = (film: Stop) => void
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .replace(/[-.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
export function Start({
  mode,
  visit,
  filmmaker,
  initialPerson = false,
}: {
  mode: Mode
  visit: Visit
  filmmaker?: (id: number, name: string) => void
  initialPerson?: boolean
}) {
  const [person, choose] = useState(initialPerson)
  const [page, turn] = useState(1)
  const [text, type] = useState('')
  const [query, search] = useState('')
  const [director, select] = useState<number>()
  const term = normalize(query)
  const local = director ? directedBy(director) : []
  const path = query ? '?query=' + encodeURIComponent(query) + '&page=' + page : ''
  const movies = useRequest<Results>(path && !person ? 'films' + path : null)
  const people = useRequest<People>(path && person && !director ? 'people' + path : null)
  const profile = useRequest<Profile>(
    director && (mode === 'live' || !local.length) ? 'people/' + director : null,
  )
  const active = director ? profile : person ? people : movies
  const names = new Map<number, string>()
  const choices = new Map<number, Summary>()
  if (term) {
    if (person && !director) {
      if (page === 1)
        for (const d of filmmakers) if (normalize(d.name).includes(term)) names.set(d.id, d.name)
      for (const d of people.data?.results ?? []) names.set(d.id, d.name)
    } else {
      for (const f of (director ? profile.data?.films : movies.data?.films) ?? [])
        choices.set(f.id, f)
      if (page === 1)
        for (const f of director
          ? local
          : startingFilms.filter(
              (f) =>
                normalize(f.title).includes(term) || normalize(f.original ?? '').includes(term),
            )) {
          const id = catalogueId(f.id, mode)
          if (!choices.has(id)) choices.set(id, { ...f, id })
        }
    }
  }
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          select(undefined)
          turn(1)
          search(text.trim())
        }}
      >
        <select
          aria-label="Search connections by"
          value={person ? 'director' : 'film'}
          onChange={(e) => {
            choose(e.target.value === 'director')
            select(undefined)
            search('')
          }}
        >
          <option value="film">Film</option>
          <option value="director">Filmmaker</option>
        </select>
        <input
          type="search"
          aria-label={person ? 'Filmmaker name' : 'Film title'}
          placeholder={person ? 'Wong Kar-wai' : 'In the Mood for Love'}
          maxLength={100}
          value={text}
          onChange={(e) => {
            type(e.target.value)
            search('')
            select(undefined)
          }}
        />
        <button disabled={!text.trim()}>Find →</button>
      </form>
      {query && (
        <div className="cx-links">
          {director && <button onClick={() => select(undefined)}>← Filmmakers</button>}
          {[...names].slice(0, filmmaker ? undefined : 10).map(([id, name]) => (
            <button key={id} onClick={() => (filmmaker ? filmmaker(id, name) : select(id))}>
              {name}
            </button>
          ))}
          {[...choices.values()].slice(0, filmmaker ? undefined : 12).map((f) => (
            <button
              key={f.id}
              onClick={() => {
                visit(f)
                search('')
                select(undefined)
              }}
            >
              {f.title} {f.year}
            </button>
          ))}
          {filmmaker && page > 1 && (
            <button onClick={() => turn(page - 1)}>← Previous results</button>
          )}
          {filmmaker && page < ((person ? people.data : movies.data)?.pages ?? 0) && (
            <button onClick={() => turn(page + 1)}>More results →</button>
          )}
          <span role="status">
            {active.error && !local.length
              ? 'Catalogue search unavailable.'
              : !local.length && !active.data
                ? 'Searching…'
                : !names.size && !choices.size
                  ? 'No matching films or directing credits.'
                  : ''}
          </span>
        </div>
      )}
    </>
  )
}

function MapView({
  edges,
  visit,
  center,
  collection,
}: {
  edges: Edge[]
  visit: Visit
  center: Summary
  collection: Collection
}) {
  return (
    <div className="cx-map" aria-label="Film network" role="group">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {edges.map((edge, i) => (
          <line
            key={edge.film.id}
            x1="50"
            y1="50"
            x2={i % 2 ? 71 : 29}
            y2={((Math.floor(i / 2) + 0.5) * 100) / 3}
            vectorEffect="non-scaling-stroke"
            strokeDasharray={edge.evidence[0]!.kind === 'Reading' ? '6 5' : undefined}
          />
        ))}
      </svg>
      <Link className="cx-center" to={'/films/' + center.id} aria-label={'View ' + center.title}>
        <Artwork key={center.id} film={center} collection={collection} />
        <strong>{center.title}</strong>
      </Link>
      {edges.map(({ film, evidence }, i) => (
        <button
          key={film.id}
          style={{ gridColumn: i % 2 ? 3 : 1, gridRow: Math.floor(i / 2) + 1 }}
          onClick={() => visit(film)}
        >
          <small>
            {evidence[0]!.type} · {evidence[0]!.label}
          </small>
          <strong>{film.title}</strong> {film.year}
        </button>
      ))}
    </div>
  )
}

export function Connections({ collection }: { collection: Collection }) {
  const { mode } = collection
  const location = useLocation()
  const navigate = useNavigate()
  const raw = new URLSearchParams(location.search).get('film')
  const id = raw && /^[1-9]\d{0,9}$/.test(raw) && Number(raw) <= 2147483647 ? Number(raw) : 0
  const trail: Stop[] = Array.isArray(location.state?.connections)
    ? location.state.connections.slice(-16)
    : []
  const [network, set] = useState<Network>()
  const [failed, fail] = useState(false)
  const [attempt, retry] = useState(0)
  const [filter, refine] = useState('')
  const [unseen, hide] = useState(false)
  const [page, turn] = useState(0)
  const [listOnly, toggle] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const results = useRef<HTMLOListElement>(null)
  function changePage(next: number) {
    turn(next)
    const target =
      listOnly || window.matchMedia('(max-width: 960px)').matches ? results.current : panel.current
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'start' })
  }
  const { rows } = useRecords(mode)
  const personal = useMemo(() => {
    const films = rows.filter((r) => r.kind === 'film')
    const data = analyse(
      films,
      rows.filter((r) => r.kind === 'diary'),
      new Map(rows.filter((r) => r.kind === 'meta').map((r) => [r.id, r])),
    )
    const watched = new Map(data.watched.filter((f) => f.tmdb).map((f) => [f.tmdb, f]))
    const favourites = data.watched
      .filter((f) => f.tmdb && (f.liked || (f.rating ?? 0) >= 4))
      .sort(preference)
      .slice(0, 4)
    return { watched, favourites }
  }, [rows])
  const current = network?.center.id === id ? network : undefined
  const center = current?.center
  useEffect(() => {
    if (location.hash === '#connections') {
      const element = id ? panel.current : document.getElementById('connections')
      element?.focus({ preventScroll: true })
      element?.scrollIntoView({ block: 'start' })
    }
  }, [location.key, id, location.hash])
  useEffect(() => {
    refine('')
    turn(0)
    fail(false)
    if (!id) {
      set(undefined)
      return
    }
    const controller = new AbortController()
    const { signal } = controller
    void explore(id, mode, signal)
      .then((v) => {
        if (!signal.aborted) set(v)
      })
      .catch(() => {
        if (!signal.aborted) fail(true)
      })
    return () => controller.abort()
  }, [id, mode, attempt])
  function go(next: number, history: Stop[]) {
    navigate('/discover' + (next ? '?film=' + next : '') + '#connections', {
      state: { connections: history.slice(-16) },
    })
  }
  const visit: Visit = (f) => {
    if (f.id === id) {
      panel.current?.focus()
      return
    }
    go(f.id, center ? [...trail, { id: center.id, title: center.title }] : trail)
  }
  function record(n: number) {
    const seen = personal.watched.get(n)
    return [
      seen && 'Watched',
      seen?.rating && seen.rating + ' / 5',
      collection.list.saved.some((f) => f.id === n) && 'Saved',
    ]
      .filter(Boolean)
      .join(' · ')
  }
  const matches = (current?.edges ?? []).flatMap((edge) => {
    if (unseen && personal.watched.has(edge.film.id)) return []
    const evidence = edge.evidence.filter((e) => !filter || e.type === filter)
    return evidence.length ? [{ ...edge, evidence }] : []
  })
  const offset = Math.min(page, Math.max(0, Math.ceil(matches.length / 6) - 1)) * 6
  const visible = matches.slice(offset, offset + 6)
  return (
    <section id="connections" tabIndex={-1} className="cx">
      <Label>From one film to another</Label>
      <h2>Cinematic Connections</h2>
      <Link className="visit" to={'/discover/constellations' + (id ? '?film=' + id : '')}>
        Explore Cinematic Constellations ↗
      </Link>
      <p>
        Follow a director across decades, a recurring image across borders or a question from one
        story into the next. Choose a film to begin.
      </p>
      <Start mode={mode} visit={visit} />
      <div className="cx-links">
        {[843, 45316, 129, 335984].map((n) => (
          <button key={n} onClick={() => visit({ ...museumFilm(n), id: catalogueId(n, mode) })}>
            {museumFilm(n).title}
          </button>
        ))}
      </div>
      {!!personal.favourites.length && (
        <div className="cx-links">
          <Label>From your favourites</Label>
          {personal.favourites.map((f) => (
            <button key={f.key} onClick={() => visit({ id: f.tmdb!, title: f.title })}>
              {f.title}
            </button>
          ))}
        </div>
      )}
      {id > 0 && (
        <section className="cx-panel" ref={panel} tabIndex={-1} aria-label="Relationship explorer">
          <div className="cx-links">
            {trail.length > 0 && (
              <button onClick={() => go(trail.at(-1)!.id, trail.slice(0, -1))}>
                ← Previous film
              </button>
            )}
            <button
              onClick={() => {
                hide(false)
                toggle(false)
                go(0, [])
              }}
            >
              Reset exploration
            </button>
          </div>
          {!!trail.length && (
            <nav className="cx-links" aria-label="Exploration trail">
              {trail.map((f, i) => (
                <button key={i} onClick={() => go(f.id, trail.slice(0, i))}>
                  {f.title} →
                </button>
              ))}
              <span aria-current="step">{center?.title}</span>
            </nav>
          )}
          {failed ? (
            <p role="alert">
              This film could not be loaded.{' '}
              <button onClick={() => retry(attempt + 1)}>Retry</button>
            </p>
          ) : !current || !center ? (
            <p role="status">Tracing connections…</p>
          ) : (
            <>
              <div className="cx-selected">
                <Link to={'/films/' + id} aria-label={'View ' + center.title}>
                  <Artwork key={id} film={center} collection={collection} />
                </Link>
                <div>
                  <Label>{[center.year, record(id)].filter(Boolean).join(' · ')}</Label>
                  <h3>
                    <Link to={'/films/' + id}>{center.title}</Link>
                  </h3>
                  <p>
                    {directors(center, mode)
                      .map((d) => d.name)
                      .join(', ')}
                  </p>
                  <Save film={center} collection={collection} full />
                </div>
              </div>
              <div className="cx-links">
                <label>
                  Relationship
                  <select
                    value={filter}
                    onChange={(e) => {
                      refine(e.target.value)
                      turn(0)
                    }}
                  >
                    <option value="">All connections</option>
                    {[...new Set(current.edges.flatMap((e) => e.evidence.map((r) => r.type)))].map(
                      (t) => (
                        <option key={t}>{t}</option>
                      ),
                    )}
                  </select>
                </label>
                {!!personal.watched.size && (
                  <label>
                    <input
                      type="checkbox"
                      checked={unseen}
                      onChange={(e) => {
                        hide(e.target.checked)
                        turn(0)
                      }}
                    />{' '}
                    Unwatched only
                  </label>
                )}
                <button
                  className="cx-switch"
                  aria-pressed={listOnly}
                  onClick={() => toggle(!listOnly)}
                >
                  {listOnly ? 'Show map' : 'List only'}
                </button>
              </div>
              {current.partial && (
                <p role="status">
                  Some credits are unavailable.{' '}
                  <button onClick={() => retry(attempt + 1)}>Retry</button>
                </p>
              )}
              {visible.length ? (
                <>
                  {!listOnly && (
                    <>
                      <p className="cx-legend">
                        Solid lines connect catalogue and museum records. Dashed lines offer a
                        curatorial reading. Select a title to move the centre.
                      </p>
                      <MapView
                        center={center}
                        collection={collection}
                        visit={visit}
                        edges={visible}
                      />
                    </>
                  )}
                  <ol className="cx-list" ref={results} tabIndex={-1} start={offset + 1}>
                    {visible.map(({ film, evidence }) => (
                      <li key={film.id}>
                        <Link to={'/films/' + film.id} aria-label={'View ' + film.title}>
                          <Artwork film={film} collection={collection} />
                        </Link>
                        <div>
                          <Label>{[film.year, record(film.id)].filter(Boolean).join(' · ')}</Label>
                          <h4>
                            <button onClick={() => visit(film)}>{film.title} ↗</button>
                          </h4>
                          {evidence.map((e, i) => (
                            <p key={i}>
                              <strong>
                                {e.kind} · {e.type}
                              </strong>{' '}
                              {e.explanation}
                            </p>
                          ))}
                          <div className="cx-links">
                            <Link to={'/films/' + film.id}>Film details</Link>
                            <Save film={film} collection={collection} full />
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <div className="cx-links">
                    {offset > 0 && (
                      <button onClick={() => changePage(offset / 6 - 1)}>
                        Earlier connections
                      </button>
                    )}
                    <span role="status">
                      {offset + 1}–{offset + visible.length} of {matches.length}
                    </span>
                    {offset + 6 < matches.length && (
                      <button onClick={() => changePage(offset / 6 + 1)}>More connections →</button>
                    )}
                  </div>
                </>
              ) : (
                <p role="status">
                  No documented connections in this selection. Try another filter or starting film.
                </p>
              )}
            </>
          )}
        </section>
      )}
      <h3>Six journeys</h3>
      <div className="cx-journeys">
        {journeys.map(([title, intro, ids]) => (
          <article key={title}>
            <h4>{title}</h4>
            <p>{intro}</p>
            <ol>
              {ids.map((n) => (
                <li key={n}>
                  <button onClick={() => visit({ ...museumFilm(n), id: catalogueId(n, mode) })}>
                    {museumFilm(n).title}
                  </button>
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </section>
  )
}
