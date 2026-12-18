import { useEffect, useMemo, useState } from 'react'
import { useRequest } from '../../data/films'
import type { Film, Mode, Results, Summary } from '../../types/films'
import { films as landmarks } from '../atlas/content'
import { museum } from './match'
import { fromSummary, metadata, fullMetadata, type Identity, type Metadata } from './store'
import { Poster } from './Picture'
import type { Catalogue, Item } from './curation'
type Choice = { film: Identity; info?: Metadata; museumId?: number }
type Add = (film: Identity, info?: Metadata) => void
const sources = ['Library', 'Watchlist', 'Museum', 'TMDB']
function Result({ choice, selected, add }: { choice: Choice; selected: boolean; add: Add }) {
  const { film, info, museumId } = choice
  const { data } = useRequest<Film>(
    museumId && !info?.poster && !info?.enriched ? 'films/' + museumId : null,
  )
  const m = data && data.id === museumId ? fullMetadata(data) : info
  return (
    <button className="cur-result" disabled={selected} onClick={() => add(film, m)}>
      <Poster film={film} m={m} list />
      <span>
        {film.title} {film.year && <small>({film.year})</small>}
        <small>
          {[
            m?.directors?.map((d) => d.name).join(', '),
            film.watched ? 'Watched' : film.saved ? 'Watchlist' : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
      </span>
      <small>{selected ? 'Selected' : '+ Add'}</small>
    </button>
  )
}
export function FilmPicker({
  catalogue,
  items,
  add,
  mode,
}: {
  catalogue: Catalogue
  items: Item[]
  add: Add
  mode: Mode
}) {
  const [source, set] = useState('Library'),
    [query, type] = useState(''),
    [room, choose] = useState(0),
    [page, turn] = useState(1)
  const [term, submit] = useState('')
  const q = query.trim()
  useEffect(() => {
    const timer = setTimeout(() => submit(q), 320)
    return () => clearTimeout(timer)
  }, [q])
  const remote = source === 'TMDB'
  const { data, error, retry } = useRequest<Results>(
    remote && term && term === q
      ? 'films?' + new URLSearchParams({ query: term, page: String(page) })
      : null,
  )
  const choices = useMemo(() => {
    function candidate(s: Summary, local = false): Choice {
      const film = catalogue.matched.get(s.id) ?? fromSummary(s)
      const still = local ? landmarks[s.id as keyof typeof landmarks] : undefined
      const info = catalogue.meta.get(s.id) ?? {
        ...metadata(s),
        poster: still?.poster ?? s.poster?.path ?? null,
        backdrop: still?.backdrop,
        directors: still?.directors,
      }
      return { film, info, museumId: local && mode === 'live' ? s.id : undefined }
    }
    if (remote) return data?.films.map((s) => candidate(s)) ?? []
    const pool: Choice[] =
      source === 'Museum'
        ? museum[room]!.films.map((f) =>
            candidate(
              {
                id: f.id,
                title: f.title,
                year: f.year,
                original: null,
                poster: null,
                language: null,
              },
              true,
            ),
          )
        : [...catalogue.films.values()]
            .filter((f) => (source === 'Library' ? f.watched : f.saved))
            .sort((a, b) => a.title.localeCompare(b.title))
            .map((f) => ({ film: f, info: catalogue.meta.get(f.tmdb ?? 0) }))
    return pool.filter(({ film, info }) =>
      [film.title, film.year, info?.original, ...(info?.directors ?? []).map((d) => d.name)]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase()),
    )
  }, [remote, source, room, catalogue, q, data, mode])
  const selected = new Set(items.map((i) => catalogue.films.get(i.film)?.tmdb ?? i.film))
  const pages = remote ? (data?.pages ?? 1) : Math.ceil(choices.length / 12)
  const results = remote ? choices : choices.slice((page - 1) * 12, page * 12)
  return (
    <>
      <div className="cur-actions">
        {sources.map((s) => (
          <button
            key={s}
            aria-pressed={source === s}
            onClick={() => {
              set(s)
              turn(1)
              type('')
            }}
          >
            {s}
          </button>
        ))}
      </div>
      {source === 'Museum' && (
        <label>
          Museum collection
          <select
            value={room}
            onChange={(e) => {
              choose(Number(e.target.value))
              turn(1)
              type('')
            }}
          >
            {museum.map((r, i) => (
              <option key={r.path} value={i}>
                {r.path.split('/')[1]?.split('#')[0]} · {r.name.replaceAll('-', ' ')}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Search {source}
        <input
          type="search"
          maxLength={100}
          value={query}
          onChange={(e) => {
            type(e.target.value)
            turn(1)
          }}
        />
      </label>
      <p className="cur-label" role="status">
        {items.length} selected · Viewing history stays unchanged
      </p>
      {error ? (
        <p>
          {error} <button onClick={retry}>Retry</button>
        </p>
      ) : remote && !q ? (
        <p>Enter a film title.</p>
      ) : remote && !data ? (
        <p>Searching…</p>
      ) : !results.length ? (
        <p>No films here. Try a different source or title.</p>
      ) : (
        results.map((choice) => (
          <Result
            key={choice.film.key}
            choice={choice}
            selected={selected.has(choice.film.tmdb ?? choice.film.key)}
            add={add}
          />
        ))
      )}
      {pages > 1 && (
        <div className="cur-actions">
          <button disabled={page <= 1} onClick={() => turn(page - 1)}>
            ← Previous
          </button>
          {page} / {pages}
          <button disabled={page >= pages} onClick={() => turn(page + 1)}>
            Next →
          </button>
        </div>
      )}
    </>
  )
}
