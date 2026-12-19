import { observeFrame } from '../../shared/motion/atmosphere'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useRequest } from '../../data/films'
import type { Catalogue, Film, Profile, Status } from '../../types/films'
import { Label } from '../../shared/ui/Primitives'
import { Attribution } from '../../shared/ui/Attribution'
import { Artwork, Save, RequestState, type Collection } from '../films/Parts'
import { profileImage } from '../films/imageSources'
import { useWatchlist } from '../films/watchlist'
import { localId, useRecords } from '../personal/store'
import { profile } from './personalize'
import { Start } from './Connections'
import { directors, filmmakers } from './relationships'
import { concepts, languages } from './vocabulary'
import {
  expand,
  personalField,
  key,
  localFilm,
  point,
  movie,
  modes,
  archive,
  museum,
  type Sky,
  type Star,
  type Point,
  type Field,
  type Personal,
} from './constellation'
import { StarChart } from './StarChart'
import { trails, type Stop, type Trail } from './trails'
import '../films/archive.css'
import './constellations.css'

const noStars: Star[] = []
const defaults = { decade: '', language: '', genre: '', rating: '', director: '', viewing: '' }
type Filters = typeof defaults
function facts(n: Star, data: Personal, collection: Collection) {
  const f = n.film
  if (!f) return
  const c = data.lookup.get(f.id)
  const full = 'crew' in f ? (f as Film) : undefined
  const year = f.year ?? c?.film.year
  const names = directors(full ?? f, collection.mode).map((d) => d.name)
  return {
    decade: year ? Math.floor(year / 10) * 10 + 's' : '',
    language: f.language ?? c?.film.language ?? '',
    genre: full?.genres.map((g) => g.name) ?? c?.genres ?? [],
    director: names.length ? names : (c?.directors ?? []),
    viewing: data.watched.has(f.id) ? 'Watched' : 'Unwatched',
  }
}
function Inspector({
  n,
  collection,
  data,
  follow,
  central,
}: {
  n: Star
  collection: Collection
  data: Personal
  follow: () => void
  central: boolean
}) {
  const f = n.film
  const details = useRequest<Film>(f && !('crew' in f) ? 'films/' + f.id : null)
  const film = details.data?.id === f?.id && details.data ? details.data : f
  const full = film && 'crew' in film ? (film as Film) : undefined
  const info = facts({ ...n, film }, data, collection)
  const person = useRequest<Profile>(
    (n.kind === 'Actor' || (n.kind === 'Director' && !central)) && !n.portrait
      ? 'people/' + n.id
      : null,
  )
  const image = n.portrait ?? person.data?.portrait?.path
  const portrait = image && profileImage(image, 'w185')
  const url = n.url ?? (n.kind === 'Director' ? '/directors/' + n.id : undefined)
  const names = full?.crew.filter((c) => c.role === 'Director').map((c) => c.name) ?? info?.director
  return (
    <aside className="sky-info" id="sky-info" tabIndex={-1} aria-label="Selected entity">
      {film && (
        <Artwork key={film.id + ':' + film.poster?.path} film={film} collection={collection} />
      )}
      {portrait && <img src={portrait} alt="" onError={(e) => (e.currentTarget.hidden = true)} />}
      <Label>
        {n.kind} {film?.year}
      </Label>
      <h3>{film?.title ?? n.name}</h3>
      {!central && (
        <button
          onClick={() => {
            const el = document.querySelector<HTMLElement>('.sky-layout button[aria-pressed=true]')
            el?.focus()
          }}
        >
          ← Return to selection
        </button>
      )}
      {person.data?.birthplace && <p>{person.data.birthplace}</p>}
      {n.note && <p>{n.note}</p>}
      {f && data.likedIds.has(f.id) && <p>★ Liked or rated at least 4/5</p>}
      {names?.length ? <p>Directed by {names.join(', ')}</p> : null}
      {info && (
        <p>
          {[
            ...info.genre,
            info.language && (languages[info.language] ?? info.language),
            full?.runtime && full.runtime + ' min',
            info.viewing,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
      {details.error && <p>Additional credits unavailable.</p>}
      {n.evidence.map((e, i) => (
        <p key={i}>
          <small>
            {e.kind} · {e.type}
          </small>
          {e.explanation}
        </p>
      ))}
      {!central && (
        <button className="visit" onClick={follow}>
          Explore from here →
        </button>
      )}
      {film && (
        <>
          <Save full film={film} collection={collection} />
          <Link className="visit" to={'/films/' + film.id}>
            View film ↗
          </Link>
        </>
      )}
      {url && (
        <Link className="visit" to={url}>
          Visit {n.name} ↗
        </Link>
      )}
    </aside>
  )
}
function Explorer({ collection }: { collection: Collection }) {
  const { mode, meta } = collection
  const [params] = useSearchParams()
  const raw = params.get('film') ?? ''
  const mine = params.get('mode') === 'personal'
  const [steps, setSteps] = useState<Stop[]>(() =>
    mine
      ? [archive]
      : /^[1-9]\d{0,9}$/.test(raw) && +raw <= 2147483647
        ? [point('Film', raw, 'Film ' + raw)]
        : [],
  )
  const [sky, setSky] = useState<Sky>(mine ? modes[3] : modes[0])
  const [list, toggle] = useState(() => window.matchMedia('(max-width:760px)').matches)
  const [selected, select] = useState('')
  function inspect(n: Star) {
    select(key(n))
    if (window.matchMedia('(max-width:900px)').matches) {
      requestAnimationFrame(() => {
        const info = document.getElementById('sky-info')
        info?.focus({ preventScroll: true })
        info?.scrollIntoView({ block: 'nearest' })
      })
    }
  }
  const [filter, refine] = useState<Filters>(defaults)
  const [query, search] = useState('')
  const [relation, limit] = useState('')
  const [offset, page] = useState(0)
  const [more, grow] = useState(false)
  const [attempt, retry] = useState(0)
  const [saved, setSaved] = useState<Trail[]>([])
  const [message, say] = useState('')
  const [result, setResult] = useState<{ id: string; field?: Field; error?: boolean }>()
  const cache = useRef(new Map<string, { field: Field; expires: number }>())
  const { rows, error } = useRecords(mode)
  const data = useMemo(() => profile(rows, mode), [rows, mode])
  const ratings = useMemo(() => new Map(data.dna.watched.map((f) => [f.tmdb, f.rating])), [data])
  const root = steps.at(-1)
  const local = root?.kind === 'Archive' || root?.kind === 'Interest'
  const personal = useMemo(
    () => (root && local ? personalField(root, data) : undefined),
    [root, local, data],
  )
  const id = root ? mode + ':' + root.kind + ':' + root.id : ''
  const field = personal ?? (result?.id === id ? result.field : undefined)
  const stage = useRef<HTMLHeadingElement>(null)
  function resetView() {
    select('')
    refine(defaults)
    search('')
    limit('')
    page(0)
    grow(false)
    say('')
  }
  function open(next: Stop[], mode: Sky = sky) {
    resetView()
    setSky(mode)
    setSteps(
      next.slice(-24).map((step, index) => (index ? step : point(step.kind, step.id, step.name))),
    )
  }
  function begin(p: Point, view: Sky = sky) {
    open([point(p.kind, p.id, p.name)], view)
  }
  useEffect(() => {
    if (!root || local) return
    const hit = cache.current.get(id)
    if (hit && hit.expires > Date.now()) {
      setResult({ id, field: hit.field })
      return
    }
    const controller = new AbortController()
    const { signal } = controller
    setResult({ id })
    const timer = setTimeout(() => {
      void expand(root, mode, meta, signal)
        .then((field) => {
          if (signal.aborted) return
          if (!field.partial) {
            if (cache.current.size >= 18) cache.current.delete(cache.current.keys().next().value!)
            cache.current.set(id, { field, expires: Date.now() + 300000 })
          }
          setResult({ id, field })
        })
        .catch(() => {
          if (!signal.aborted) setResult({ id, error: true })
        })
    }, 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [root, id, mode, meta, attempt, local])
  useEffect(() => {
    if (root) {
      stage.current?.focus({ preventScroll: true })
      stage.current?.scrollIntoView({ block: 'start' })
    }
  }, [root])
  useEffect(() => {
    let active = true
    void trails(mode)
      .then((items) => {
        if (active) setSaved(items)
      })
      .catch(() => {
        if (active) say('Trail storage is unavailable in this browser.')
      })
    return () => {
      active = false
    }
  }, [mode])
  async function write(action: Trail | string) {
    try {
      setSaved(await trails(mode, action))
      say(typeof action === 'string' ? 'Trail deleted.' : 'Trail saved on this device.')
    } catch {
      say('Could not update local trails. Check browser storage.')
    }
  }
  const path = steps.map((s, i) =>
    i === steps.length - 1 && field ? { ...s, name: field.center.name } : s,
  )
  function save(old?: Trail) {
    const name = window
      .prompt('Trail name', old?.name ?? path.map((p) => p.name).join(' → '))
      ?.trim()
    if (name)
      void write({
        name: name.slice(0, 120),
        key: old?.key ?? localId(),
        sky: old?.sky ?? sky,
        steps: old?.steps ?? path,
        updated: Date.now(),
      })
  }
  const all = field?.neighbors ?? noStars
  const types = [...new Set(all.flatMap((n) => n.evidence.map((e) => e.type)))]
  const records = useMemo(
    () => all.map((n) => ({ n, info: facts(n, data, collection) })),
    [all, data, collection],
  )
  const values = (k: 'language' | 'decade' | 'genre' | 'director') =>
    [...new Set(records.flatMap(({ info }) => info?.[k] ?? []).filter(Boolean))].sort()
  const options: Record<keyof Filters, string[]> = {
    decade: values('decade'),
    language: values('language'),
    genre: values('genre'),
    director: values('director'),
    rating: ['Liked or highly rated', '4', '3', '2', '1'],
    viewing: ['Watched', 'Unwatched'],
  }
  const filtering = Object.values(filter).some(Boolean)
  const matches = records.flatMap(({ n, info }) => {
    if (query && !n.name.toLowerCase().includes(query.trim().toLowerCase())) return []
    if (filtering) {
      if (!info || !n.film) return []
      if (
        (filter.genre && !info.genre.includes(filter.genre)) ||
        (filter.director && !info.director.includes(filter.director)) ||
        (filter.decade && filter.decade !== info.decade) ||
        (filter.language && filter.language !== info.language) ||
        (filter.viewing && filter.viewing !== info.viewing)
      )
        return []
      if (
        filter.rating &&
        (Number(filter.rating)
          ? (ratings.get(n.film.id) ?? 0) < Number(filter.rating)
          : !data.likedIds.has(n.film.id))
      )
        return []
    }
    const evidence = n.evidence.filter((e) => !relation || e.type === relation)
    return evidence.length ? [{ ...n, evidence }] : []
  })
  const size = more ? 12 : 8
  const start = Math.min(offset, Math.max(0, Math.ceil(matches.length / size) - 1) * size)
  const visible = matches.slice(start, start + size)
  const selectedStar = visible.find((n) => key(n) === selected)
  const active = selectedStar ?? field?.center
  function follow() {
    if (!selectedStar) return
    const { kind, type, explanation } = selectedStar.evidence[0]!
    open([
      ...path,
      {
        ...point(selectedStar.kind, selectedStar.id, selectedStar.name),
        via: { kind, type, explanation },
      },
    ])
  }
  const light = '/discover' + (root?.kind === 'Film' ? '?film=' + root.id : '') + '#connections'
  const starters =
    sky === modes[0]
      ? [843, 45316, 129, 335984].map((n) => movie(localFilm(n, mode)))
      : sky === modes[1]
        ? filmmakers
            .filter((d) =>
              ['Satyajit Ray', 'Wong Kar-wai', 'Christopher Nolan', 'Bong Joon-ho'].includes(
                d.name,
              ),
            )
            .map((d) => point('Director', d.id, d.name))
        : sky === modes[2]
          ? Object.keys(concepts).map((t) => point('Theme', t, t))
          : sky === modes[3]
            ? [archive]
            : [museum]
  return (
    <>
      <div className="sky-tools">
        <Link to={light}>← Cinematic Connections</Link>
        <button onClick={() => toggle(!list)}>
          {list ? 'Use immersive chart' : 'Use accessible list'}
        </button>
        {root && <button onClick={() => open([])}>New exploration</button>}
      </div>
      {!root ? (
        <header>
          <Label>Discovery Room · Cinematic Constellations</Label>
          <h1>
            The Cinematic <em>Universe.</em>
          </h1>
          <p>Every film belongs to a constellation of stories.</p>
          <div className="sky-tools" role="group" aria-label="Universe">
            {modes.map((s) => (
              <button key={s} aria-pressed={sky === s} onClick={() => setSky(s)}>
                {s}
              </button>
            ))}
          </div>
          {(sky === modes[0] || sky === modes[1]) && (
            <Start
              key={sky}
              mode={mode}
              initialPerson={sky === modes[1]}
              filmmaker={(id, name) => begin(point('Director', id, name), modes[1])}
              visit={(f) => begin(movie(f), modes[0])}
            />
          )}
          <h2>Choose a starting point</h2>
          {sky === modes[3] && (
            <p>
              Drawn from your archive on this device. Filters use known film records. Follow a film
              to find unwatched connections.
            </p>
          )}
          <div className="cx-links">
            {starters.map((p) => (
              <button key={key(p)} onClick={() => begin(p)}>
                {p.name} ↗
              </button>
            ))}
          </div>
        </header>
      ) : (
        <>
          <h1 ref={stage} tabIndex={-1}>
            {field?.center.name ?? root.name}
          </h1>
          <small>
            {sky} · {steps.length} of 24 trail stops
          </small>
          <nav className="sky-tools" aria-label="Exploration trail">
            {path.map((p, i) => (
              <button
                key={i}
                title={p.via?.explanation}
                aria-current={i === steps.length - 1 ? 'step' : undefined}
                onClick={() => open(path.slice(0, i + 1))}
              >
                {i + 1}. {p.name}
              </button>
            ))}
          </nav>
          <div className="sky-tools">
            <button onClick={() => open(path.slice(0, -1))}>← Previous</button>
            <button onClick={() => open(path.slice(0, 1))}>Reset exploration</button>
            <button disabled={steps.length < 2} onClick={() => save()}>
              Save trail
            </button>
          </div>
          {root.via && (
            <p>
              {root.via.kind} · {root.via.explanation}
            </p>
          )}
          {!field ? (
            result?.id === id && result.error ? (
              <RequestState
                error="This catalogue branch is unavailable."
                retry={() => retry(attempt + 1)}
              />
            ) : (
              <p role="status">Tracing connections…</p>
            )
          ) : (
            <>
              <div className="sky-tools">
                <input
                  type="search"
                  placeholder="Find a connection"
                  aria-label="Search this constellation"
                  value={query}
                  onChange={(e) => {
                    search(e.target.value)
                    page(0)
                  }}
                />
                <select
                  aria-label="Relationship type"
                  value={relation}
                  onChange={(e) => {
                    limit(e.target.value)
                    page(0)
                  }}
                >
                  <option value="">All relationships</option>
                  {types.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <button onClick={resetView}>Clear filters</button>
              </div>
              <details open={sky === modes[3]}>
                <summary>Film filters · {matches.length} connections</summary>
                <div className="sky-tools">
                  {(Object.keys(options) as (keyof Filters)[]).map((k) => (
                    <label key={k}>
                      {k === 'director' ? 'Filmmaker' : k}
                      <select
                        value={filter[k]}
                        onChange={(e) => {
                          refine({ ...filter, [k]: e.target.value })
                          page(0)
                        }}
                      >
                        <option value="">All</option>
                        {options[k].map((v) => (
                          <option key={v} value={v}>
                            {k === 'language'
                              ? (languages[v] ?? v)
                              : k === 'rating' && Number(v)
                                ? v + '+'
                                : v}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </details>
              {field.partial && (
                <p role="status">
                  Some catalogue records were unavailable.{' '}
                  <button onClick={() => retry(attempt + 1)}>Retry</button>
                </p>
              )}
              <div className="sky-tools">
                <button disabled={!start} onClick={() => page(start - size)}>
                  ← Earlier
                </button>
                <span role="status">
                  {matches.length ? start + 1 : 0}–{start + visible.length} of {matches.length}
                </span>
                <button
                  disabled={start + size >= matches.length}
                  onClick={() => page(start + size)}
                >
                  Next →
                </button>
                {(more || matches.length > 8) && (
                  <button
                    onClick={() => {
                      grow(!more)
                      page(0)
                    }}
                  >
                    {more ? 'Collapse branch' : 'Expand to twelve'}
                  </button>
                )}
              </div>
              {!visible.length && (
                <p>
                  {root.kind === 'Archive' && !all.length
                    ? 'Add matched films to your Personal Archive to begin.'
                    : 'No supported connections here. Change the filters or choose another starting point.'}
                </p>
              )}
              <div className="sky-layout">
                {list ? (
                  <ol className="sky-list">
                    {[field.center, ...visible].map((n) => (
                      <li key={key(n)}>
                        <button
                          aria-pressed={
                            selected === key(n) || (!selectedStar && n === field.center)
                          }
                          onClick={() => inspect(n)}
                        >
                          <small>
                            {n.kind} {n.film?.year}{' '}
                            {n.film && data.likedIds.has(n.film.id)
                              ? '· Liked or highly rated'
                              : ''}
                          </small>
                          {n.name}
                          {n.evidence.map((e, i) => (
                            <span key={i}>
                              {e.kind} · {e.explanation}
                            </span>
                          ))}
                        </button>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="sky-map" ref={observeFrame} key={id}>
                    <StarChart
                      center={field.center}
                      stars={visible}
                      selected={active ?? field.center}
                      choose={inspect}
                      collection={collection}
                      positive={data.likedIds}
                    />
                  </div>
                )}
                {active && (
                  <Inspector
                    key={key(active)}
                    n={active}
                    central={!selectedStar}
                    follow={follow}
                    data={data}
                    collection={collection}
                  />
                )}
              </div>
            </>
          )}
        </>
      )}
      <section>
        <h2>Saved trails</h2>
        <p role="status">
          {message || (!saved.length ? 'Follow two or more points to save a trail here.' : '')}
        </p>
        {saved.map((t) => (
          <div className="sky-tools" key={t.key}>
            <button onClick={() => open(t.steps, t.sky)}>
              {t.name} · {t.steps.length} stops ↗
            </button>
            <button onClick={() => save(t)}>Rename</button>
            <button
              onClick={() => {
                if (confirm('Delete “' + t.name + '” from this browser?')) void write(t.key)
              }}
            >
              Delete
            </button>
          </div>
        ))}
      </section>
      {(error || collection.list.warning) && <p role="alert">{error || collection.list.warning}</p>}
      <Attribution />
    </>
  )
}
export default function Constellations() {
  const status = useRequest<Status>('status'),
    catalogue = useRequest<Catalogue>('catalogue')
  const mode = status.data?.mode
  const list = useWatchlist(mode)
  return (
    <article className="sky">
      <title>Cinematic Constellations — Cinematheque</title>
      {mode && catalogue.data ? (
        <Explorer key={mode} collection={{ mode, meta: catalogue.data, list, back: '/discover' }} />
      ) : (
        <RequestState
          error={status.error || catalogue.error}
          retry={() => {
            status.retry()
            catalogue.retry()
          }}
        />
      )}
    </article>
  )
}
