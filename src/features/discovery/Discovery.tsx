import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { useRequest } from '../../data/films'
import type { Catalogue, Status } from '../../types/films'
import { Attribution } from '../../shared/ui/Attribution'
import { Label } from '../../shared/ui/Primitives'
import { Recommendation } from './Recommendation'
import { Tonight } from './Tonight'
import { Connections } from './Connections'
import { Curator } from './Curator'
import { Artwork, type Collection } from '../films/Parts'
import { useWatchlist } from '../films/watchlist'
import { films } from '../atlas/content'
import { concepts, genreWords, languages, pathways, prompts } from './vocabulary'
import { discover, empty, interpret, type Filters } from './engine'
import '../films/archive.css'
import './discovery.css'

const options: Record<keyof Filters, [string, Record<string, string>]> = {
  source: [
    'Source',
    { outside: 'Outside the museum', museum: 'Museum collections', saved: 'Personal watchlist' },
  ],
  mood: ['Mood or theme', Object.fromEntries(Object.keys(concepts).map((k) => [k, k]))],
  genre: ['Genre', Object.fromEntries(Object.keys(genreWords).map((k) => [k, k]))],
  language: ['Language', languages],
  period: [
    'Decade',
    Object.fromEntries(Array.from({ length: 13 }, (_, i) => [1900 + i * 10, 1900 + i * 10 + 's'])),
  ],
  runtime: [
    'Runtime',
    {
      '90': 'Under 90 minutes',
      '120': 'Under two hours',
      '150': 'Under 150 minutes',
      '180': 'Under three hours',
    },
  ],
}
function Still({
  id,
  collection,
  eager = false,
}: {
  id: number
  collection?: Collection
  eager?: boolean
}) {
  const f = films[id as keyof typeof films]
  return collection && collection.mode === 'live' && f.backdrop ? (
    <Artwork
      wide
      eager={eager}
      collection={collection}
      film={{ ...f, poster: { path: f.backdrop } }}
    />
  ) : (
    <div className="film-scene" aria-hidden="true" />
  )
}
type Selection = Awaited<ReturnType<typeof discover>>
export default function Discovery() {
  const status = useRequest<Status>('status')
  const catalogue = useRequest<Catalogue>('catalogue')
  const mode = status.data?.mode
  const list = useWatchlist(mode)
  const meta = catalogue.data
  const collection = mode && meta ? { mode, meta, list, back: '/discover' } : undefined
  const [draft, type] = useState('')
  const [request, submit] = useState<{ q: string; filters: Filters }>()
  const [selection, set] = useState<Selection>()
  const [problem, fail] = useState('')
  const results = useRef<HTMLElement>(null)
  const intent = useMemo(() => request && interpret(request.q, request.filters), [request])
  const savedIds = intent?.source === 'saved' ? list.saved.map((f) => f.id).join(',') : ''
  const error = status.error || catalogue.error
  const reading = intent
    ? [
        ...intent.themes,
        intent.genre,
        intent.director,
        intent.reference?.title,
        intent.language && languages[intent.language],
        intent.country,
        intent.period && String(intent.period) + (intent.span === 10 ? 's' : ''),
        intent.max && 'Under ' + intent.max + ' min',
        intent.min && 'Over ' + intent.min + ' min',
        intent.title && 'Title lookup',
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  function run(q: string, filters: Filters, move = true) {
    if (move) type(q)
    fail('')
    set(undefined)
    submit({ q: q.trim(), filters })
    if (move) requestAnimationFrame(() => results.current?.focus())
  }
  useEffect(() => {
    if (!intent || !mode || !meta) return
    const controller = new AbortController()
    const { signal } = controller
    const timer = setTimeout(() => {
      void discover(intent, meta, mode, signal, savedIds.split(',').filter(Boolean).map(Number))
        .then((data) => {
          if (!signal.aborted) set(data)
        })
        .catch(() => {
          if (!signal.aborted) fail('Film details are unavailable. Try again shortly.')
        })
    }, 200)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [intent, mode, meta, savedIds])
  const filters = request?.filters ?? empty
  const active = !!draft.trim() || Object.values(filters).some(Boolean)
  return (
    <article className="discovery">
      <title>The Discovery Room — Cinematheque</title>
      <div className="folio">
        <Label>Collection 07 · The Discovery Room</Label>
        <Link to="/lobby">Grand Lobby ↗</Link>
      </div>
      <header>
        <h1>
          What do you feel <em>like watching?</em>
        </h1>
        <p>
          Begin with a feeling, a place or a film you love. We’ll look for connections in the
          museum’s notes and the film catalogue.
        </p>
      </header>
      <div className="dr-hero">
        <Still id={843} collection={collection} eager />
      </div>
      <section className="paper dr-search" aria-label="Find a film">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (active) run(draft, filters)
          }}
        >
          <input
            aria-label="Describe a film or mood"
            placeholder="A love that never quite happened…"
            value={draft}
            maxLength={100}
            onChange={(e) => type(e.target.value)}
          />
          <button disabled={!active}>
            Explore <ArrowRight size={20} aria-hidden="true" />
          </button>
        </form>
        <div className="dr-prompts">
          {collection && (
            <a className="text-link" href="#tonight">
              Tonight at the Cinema ↓
            </a>
          )}
          {collection && (
            <a className="text-link" href="#connections">
              Cinematic Connections ↓
            </a>
          )}
          {prompts.map((p) => (
            <button key={p} onClick={() => run(p, empty)}>
              {p}
            </button>
          ))}
        </div>
      </section>
      {error ? (
        <p role="alert">
          The catalogue is unavailable.{' '}
          <button
            className="text-link"
            onClick={() => {
              status.retry()
              catalogue.retry()
            }}
          >
            Retry connection
          </button>
        </p>
      ) : !collection ? (
        <p role="status">Opening the catalogue…</p>
      ) : mode === 'fixture' ? (
        <p>Fixture mode · Limited metadata and artwork.</p>
      ) : null}
      {list.warning && <p role="alert">{list.warning}</p>}
      {request && (
        <section className="dr-results" ref={results} tabIndex={-1} aria-label="Discovery results">
          <Label>From the collection</Label>
          <h2>{request.q || 'Your selection'}</h2>
          {reading && <p aria-live="polite">Looking for · {reading}</p>}
          <div className="dr-filters">
            {(Object.keys(options) as (keyof Filters)[]).map((k) => {
              const [name, choices] = options[k]
              return (
                <label key={k}>
                  {name}
                  <select
                    value={filters[k]}
                    onChange={(e) => {
                      const updated = { ...filters, [k]: e.target.value }
                      if (!request.q && !Object.values(updated).some(Boolean)) {
                        submit(undefined)
                        return
                      }
                      run(request.q, updated, false)
                    }}
                  >
                    <option value="">
                      {k === 'source' ? 'Entire film catalogue' : 'From prompt'}
                    </option>
                    {Object.entries(choices).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              )
            })}
            <button
              onClick={() => {
                type('')
                submit(undefined)
              }}
            >
              Clear all
            </button>
          </div>
          <p className="dr-note">
            Matches use a curated vocabulary and catalogue credits. Choose a theme to narrow the
            selection. Other filters override the prompt.
          </p>
          <div role="status">
            {problem ? (
              <>
                {problem}{' '}
                <button className="text-link" onClick={() => run(request.q, filters)}>
                  Retry
                </button>
              </>
            ) : !selection ? (
              !error && 'Reading film records…'
            ) : (
              <>
                {selection.partial && (
                  <p>
                    Some records were unavailable.{' '}
                    <button className="text-link" onClick={() => run(request.q, filters)}>
                      Retry
                    </button>
                  </p>
                )}
                {!selection.items.length && (
                  <p>
                    No close matches in this selection. Try one of the prompts or remove a
                    constraint.
                  </p>
                )}
              </>
            )}
          </div>
          {collection && selection && (
            <div className="dr-list">
              {selection.items.map((item, i) => (
                <Recommendation key={item.film.id} item={item} lead={!i} collection={collection} />
              ))}
            </div>
          )}
        </section>
      )}
      <Link className="dr-constellations" to="/discover/constellations">
        <div>
          <Label>Immersive exploration</Label>
          <h2>Cinematic <em>Constellations</em></h2>
          <p>Trace a film through its cast, its director and the ideas it shares with other stories.</p>
          <span className="visit">Enter the Cinematic Universe ↗</span>
        </div>
        <Still id={157336} collection={collection} />
      </Link>
      {collection && <Tonight key={'tonight-' + collection.mode} collection={collection} />}
      {collection && <Connections key={collection.mode} collection={collection} />}
      {collection && <Curator key={'curator-' + collection.mode} collection={collection} />}
      <section className="dr-paths">
        <Label>Six starting points</Label>
        <h2>Paths through cinema</h2>
        <div>
          {pathways.map(([name, theme, copy, id]) => (
            <article key={theme}>
              <button onClick={() => run(theme, empty)}>
                <Still id={id} collection={collection} />
                <span>{name} ↗</span>
              </button>
              <p>{copy}</p>
              <p className="dr-note">
                {concepts[theme][1]
                  .filter((k) => k in films)
                  .slice(0, 3)
                  .map((k) => (
                    <Link key={k} to={'/films/' + k}>
                      {films[k as keyof typeof films].title}
                    </Link>
                  ))}
              </p>
            </article>
          ))}
        </div>
      </section>
      {mode === 'live' && <Attribution />}
    </article>
  )
}
