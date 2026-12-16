import { useEffect, useState, useRef } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, ArrowRight, Search, X, RotateCcw } from 'lucide-react'
import { filters, useRequest } from '../../data/films'
import type { Catalogue, Results, Status } from '../../types/films'
import { exhibitionForFilm } from '../museum/content'
import { Attribution } from '../../shared/ui/Attribution'
import { Gallery, RequestState, ReturnLink, type Collection } from './Parts'
import { useWatchlist } from './watchlist'
import { Screening } from './Screening'
import './archive.css'

function TitleSearch({ value, change }: { value: string; change: (s: string) => void }) {
  const field = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(value)
  const [previous, setPrevious] = useState(value)
  const [composing, setComposing] = useState(false)
  if (previous !== value) {
    setPrevious(value)
    setText(value)
  }
  useEffect(() => {
    if (text.trim() === value || composing) return
    const timer = setTimeout(() => change(text.trim()), 350)
    return () => clearTimeout(timer)
  }, [text, value, change, composing])
  return (
    <div className="title-search">
      <label htmlFor="archive-query">Film title</label>
      <span>
        <Search size={19} aria-hidden="true" />
        <input
          ref={field}
          id="archive-query"
          type="search"
          placeholder="Search by title or original title"
          maxLength={100}
          value={text}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !composing) change(text.trim())
          }}
        />
        {text && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setText('')
              change('')
              field.current?.focus()
            }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </span>
    </div>
  )
}

function Browse({ collection }: { collection: Collection }) {
  const [params, setParams] = useSearchParams()
  const view = params.get('view')
  const saved = view === 'saved'
  const search = view === 'search'
  const api = filters(params)
  const waiting = search && !api.has('query')
  const request = useRequest<Results>(saved || waiting ? null : api.size ? 'films?' + api : 'films')
  const data = saved
    ? { films: collection.list.saved, total: collection.list.saved.length, page: 1, pages: 1 }
    : request.data
  const { genres, languages } = collection.meta
  function update(key: string, value: string) {
    // A preceding router update can reach history before React commits the render.
    const next = new URLSearchParams(window.location.search)
    if (key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: key === 'query' })
    if (key === 'page') {
      const section = document.getElementById('matches')
      section?.focus({ preventScroll: true })
      section?.scrollIntoView()
    }
  }
  const year = new Date().getFullYear() + 1
  return (
    <>
      <title>The Film Archive — Cinematheque</title>
      <header className="archive-heading">
        <h1>
          The Film <em>Archive.</em>
        </h1>
        <p>A world of stories, waiting to be discovered.</p>
      </header>
      <nav aria-label="Archive views" className="archive-tabs">
        <Link to="/films" aria-current={!saved && !search ? 'page' : undefined}>
          Browse
        </Link>
        <Link to="/films?view=search" aria-current={search ? 'page' : undefined}>
          Search titles
        </Link>
        <Link to="/films?view=saved" aria-current={saved ? 'page' : undefined}>
          Saved ({collection.list.saved.length})
        </Link>
      </nav>
      {saved && <p className="my-5 text-sm">Saved on this browser for 150 days.</p>}
      {!saved && (
        <div className="film-filters">
          {search ? (
            <TitleSearch value={api.get('query') ?? ''} change={(s) => update('query', s)} />
          ) : (
            <>
              <label>
                Genre
                <select
                  value={api.get('genre') ?? ''}
                  onChange={(e) => update('genre', e.target.value)}
                >
                  <option value="">All genres</option>
                  {genres.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Original language
                <select
                  value={api.get('language') ?? ''}
                  onChange={(e) => update('language', e.target.value)}
                >
                  <option value="">All languages</option>
                  {[...languages]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.name}
                      </option>
                    ))}
                </select>
              </label>
            </>
          )}
          <label>
            Release year
            <select value={api.get('year') ?? ''} onChange={(e) => update('year', e.target.value)}>
              <option value="">All years</option>
              {Array.from({ length: year - 1869 }, (_, i) => (
                <option key={i}>{year - i}</option>
              ))}
            </select>
          </label>
          {!search && (
            <label>
              Sort by
              <select
                value={api.get('sort') ?? ''}
                onChange={(e) => update('sort', e.target.value)}
              >
                <option value="">
                  {collection.mode === 'fixture' ? 'Catalogue order' : 'Popularity'}
                </option>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="title">Title A–Z</option>
              </select>
            </label>
          )}
          <button
            type="button"
            className="filter-reset"
            onClick={() => setParams(search ? { view: 'search' } : {})}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Reset filters
          </button>
        </div>
      )}
      <div id="matches" tabIndex={-1}>
        {waiting ? (
          <p className="result-state">
            Enter a film title to search. You can also narrow your search by year.
          </p>
        ) : !data ? (
          <RequestState {...request} />
        ) : (
          <>
            <div className="film-count label" role="status">
              <span>
                {data.total.toLocaleString()} {data.total === 1 ? 'film' : 'films'}
              </span>
              {data.pages > 1 && (
                <span>
                  Page {data.page} / {data.pages}
                </span>
              )}
            </div>
            {data.films.length ? (
              <Gallery films={data.films} collection={collection} />
            ) : (
              <p className="result-state">
                {saved
                  ? 'Save films with the bookmark beside each title.'
                  : 'No films on this page. Try another title or reset your filters.'}
              </p>
            )}
            {(data.pages > 1 || data.page > 1) && (
              <nav aria-label="Film pages" className="film-pages">
                <button
                  disabled={data.page <= 1}
                  onClick={() => update('page', String(data.page - 1))}
                >
                  <ArrowLeft size={18} />
                  Previous
                </button>
                <span>
                  {data.page} / {data.pages}
                </span>
                <button
                  disabled={data.page >= data.pages}
                  onClick={() => update('page', String(data.page + 1))}
                >
                  Next
                  <ArrowRight size={18} />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </>
  )
}

function CollectionView({ status, id }: { status: Status; id?: string }) {
  const meta = useRequest<Catalogue>('catalogue')
  const list = useWatchlist(status.mode)
  const location = useLocation()
  const origin = location.state?.back
  const back = id
    ? typeof origin === 'string' && /^\/films(\?|$)/.test(origin)
      ? origin
      : '/films'
    : '/films' + location.search
  const collection = meta.data && { mode: status.mode, meta: meta.data, list, back }
  return (
    <>
      <div className="folio">
        <ReturnLink back={id ? back : undefined} />
        <span className="label">
          Collection 01 ·{' '}
          {status.mode === 'live'
            ? 'TMDB catalogue'
            : (id && exhibitionForFilm(Number(id))) || location.search.includes('view=saved')
              ? 'Fixture mode · Offline catalogue'
              : 'Fixture mode · Fictional films'}
        </span>
      </div>
      {list.warning && <p role="alert">{list.warning}</p>}
      {!collection ? (
        <RequestState {...meta} />
      ) : id ? (
        <Screening id={id} collection={collection} />
      ) : (
        <Browse collection={collection} />
      )}
      {status.mode === 'live' && <Attribution />}
    </>
  )
}

export default function Archive() {
  const { id } = useParams()
  const status = useRequest<Status>('status')
  return (
    <section className={'archive ' + (id ? 'screening' : 'paper')}>
      {status.data ? (
        <CollectionView status={status.data} id={id} />
      ) : (
        <>
          <ReturnLink />
          <RequestState {...status} />
        </>
      )}
    </section>
  )
}
