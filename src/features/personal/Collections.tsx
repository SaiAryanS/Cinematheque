import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import type { Mode } from '../../types/films'
import { change, localId, type Row, type Metadata, type Identity, type Collection } from './store'
import { Cover, Presentation, number } from './Presentation'
import { Studio } from './Studio'
import { path, route } from './curation'
import './studio.css'

export default function Collections({
  rows,
  mode,
  films,
  meta,
}: {
  rows: Row[]
  mode: Mode
  films: Identity[]
  meta: Map<number, Metadata>
}) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [msg, say] = useState(''),
    [busy, wait] = useState(false)
  const catalogue = useMemo(() => {
    const matched = new Map<number, Identity>()
    for (const f of films) if (f.tmdb && (f.watched || !matched.has(f.tmdb))) matched.set(f.tmdb, f)
    return { matched, films: new Map(films.map((f) => [f.key, f])), meta }
  }, [films, meta])
  const shows = rows.filter((r) => r.kind === 'collection').sort((a, b) => b.updated - a.updated)
  const key = params.get('edit') ?? params.get('view')
  const current = shows.find((c) => c.key === key)
  async function create(from?: Collection) {
    const key = 'collection:' + localId(),
      now = Date.now()
    wait(true)
    try {
      await change(
        mode,
        (r) =>
          r.set(key, {
            kind: 'collection',
            subtitle: '',
            description: '',
            items: [],
            ...from,
            key,
            created: now,
            updated: now,
            manual: true,
            title: from ? from.title.slice(0, 143) + ' (copy)' : 'Untitled exhibition',
            ready: false,
          }),
        [key],
      )
      navigate(route(key, true))
    } catch {
      say('Could not create a local exhibition.')
    } finally {
      wait(false)
    }
  }
  async function remove(c: Collection) {
    if (
      !confirm(
        'Delete “' +
          c.title +
          '” and its curatorial notes? Your films, reviews and watchlist will stay in your archive.',
      )
    )
      return
    try {
      await change(mode, (r) => r.delete(c.key), [c.key])
      say('Exhibition deleted.')
    } catch {
      say('Could not delete this exhibition.')
    }
  }
  return (
    <div className="cur paper">
      {key !== null ? (
        !current ? (
          <div className="cur-bar">
            <Link to={path}>← Personal Exhibitions</Link> Exhibition unavailable in the current
            local records.
          </div>
        ) : params.has('edit') ? (
          <Studio key={key} initial={current} base={catalogue} mode={mode} />
        ) : (
          <>
            <nav className="cur-bar">
              <Link to={path}>← Personal Exhibitions</Link>
              <Link
                to={
                  '/archive/wrapped?' +
                  new URLSearchParams({ studio: 'exhibition', collection: key })
                }
              >
                Create artwork ↗
              </Link>
              <Link to={route(key, true)}>Edit exhibition ↗</Link>
            </nav>
            <Presentation c={current} catalogue={catalogue} />
          </>
        )
      ) : (
        <>
          <header className="cur-index">
            <p className="cur-label">The Personal Archive / Curatorial Collection</p>
            <h1>Cinema, through your eyes.</h1>
            <p>
              Some films belong together. Not because of their genre or their director, but because
              of what they mean to you.
            </p>
            <button className="cur-primary" disabled={busy} onClick={() => void create()}>
              Create an exhibition ↗
            </button>
            <span role="status">{msg}</span>
          </header>
          {!shows.length ? (
            <div className="cur-empty">
              <span aria-hidden="true">01</span>
              <div>
                <h2>A gallery waiting for its first film.</h2>
                <p>Choose a film you keep returning to. What would you screen beside it?</p>
              </div>
            </div>
          ) : (
            shows.map((c, i) => (
              <article className="cur-listing" data-theme={c.theme ?? 'classic'} key={c.key}>
                <Link to={route(c.key)} aria-label={'View ' + c.title}>
                  <Cover c={c} catalogue={catalogue} />
                </Link>
                <div>
                  <p className="cur-label">
                    {number(i + 1)} / {c.ready ? 'Ready' : 'Draft'} · {c.items.length}{' '}
                    {c.items.length === 1 ? 'film' : 'films'}
                  </p>
                  <h2>
                    <Link to={route(c.key)}>{c.title}</Link>
                  </h2>
                  {c.subtitle && <h3>{c.subtitle}</h3>}
                  {c.description && <p>{c.description}</p>}
                  <small>
                    Modified{' '}
                    {new Date(c.updated).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  </small>
                  <div className="cur-actions">
                    <Link to={route(c.key)}>View ↗</Link>
                    <Link to={route(c.key, true)}>Edit / rename</Link>
                    <button disabled={busy} onClick={() => void create(c)}>
                      Duplicate
                    </button>
                    <button onClick={() => void remove(c)}>Delete</button>
                  </div>
                </div>
              </article>
            ))
          )}
        </>
      )}
    </div>
  )
}
