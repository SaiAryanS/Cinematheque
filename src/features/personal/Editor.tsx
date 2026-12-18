import './personal.css'
import { useState } from 'react'
import type { Film, Mode } from '../../types/films'
import {
  localId,
  change,
  fromSummary,
  fullMetadata,
  useRecords,
  type Identity,
  type Row,
} from './store'
export function Editor({
  film,
  rows,
  mode,
  detail,
  expanded = false,
}: {
  film: Identity
  rows: Row[]
  mode: Mode
  detail?: Film
  expanded?: boolean
}) {
  const [date, setDate] = useState(''),
    [repeat, re] = useState(false),
    [msg, say] = useState('')
  async function write(fn: (r: Map<string, Row>, f: Identity) => void) {
    try {
      await change(mode, (r) => {
        const current = r.get(film.key),
          f = current?.kind === 'film' ? current : film
        r.set(f.key, f)
        if (detail) {
          const m = fullMetadata(detail)
          r.set(m.key, m)
        }
        fn(r, f)
      })
      say('Saved locally.')
      return true
    } catch {
      say('Could not save changes.')
      return false
    }
  }
  const patch = (data: Partial<Identity>) =>
    write((r, f) => {
      if (data.saved !== undefined && f.tmdb)
        for (const other of r.values()) {
          if (other.kind === 'film' && other.tmdb === f.tmdb && other.saved && other.key !== f.key)
            r.set(other.key, { ...other, saved: false, manual: true, updated: Date.now() })
        }
      r.set(f.key, { ...f, ...data, manual: true, updated: Date.now() })
    })
  return (
    <details className="personal-edit" open={expanded || undefined}>
      <summary>Personal record · {film.title}</summary>
      <button onClick={() => patch({ watched: !film.watched })}>
        {film.watched ? 'Mark unwatched' : 'Mark watched'}
      </button>
      <button onClick={() => patch({ liked: !film.liked })}>
        {film.liked ? 'Unlike' : 'Like film'}
      </button>
      <button onClick={() => patch({ saved: !film.saved })}>
        {film.saved ? 'Remove from watchlist' : 'Add to watchlist'}
      </button>
      {expanded ? (
        <fieldset className="shelf-rating">
          <legend>Personal rating · {film.rating ? film.rating + ' / 5' : 'Unrated'}</legend>
          <div>
            {Array.from({ length: 10 }, (_, i) => {
              const value = (i + 1) / 2
              return (
                <label key={value} data-lit={(film.rating ?? 0) >= value}>
                  <input
                    type="radio"
                    name="personal-rating"
                    aria-label={value + ' stars'}
                    checked={film.rating === value}
                    onChange={() => patch({ rating: value })}
                  />
                  <span aria-hidden="true">★</span>
                </label>
              )
            })}
          </div>
          <button disabled={!film.rating} onClick={() => patch({ rating: undefined })}>
            Clear rating
          </button>
        </fieldset>
      ) : (
        <label>
          Personal rating
          <select
            value={film.rating ?? ''}
            onChange={(e) => patch({ rating: Number(e.target.value) || undefined })}
          >
            <option value="">Unrated</option>
            {Array.from({ length: 10 }, (_, i) => (
              <option key={i}>{(i + 1) / 2}</option>
            ))}
          </select>
        </label>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void patch({ review: String(new FormData(e.currentTarget).get('review') ?? '') })
        }}
      >
        <label>
          Personal review
          <textarea name="review" key={film.review} defaultValue={film.review} />
        </label>
        <button>Save review</button>
      </form>
      <label>
        Viewing date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label>
        <input type="checkbox" checked={repeat} onChange={(e) => re(e.target.checked)} />
        Rewatch
      </label>
      <button
        disabled={!date}
        onClick={() =>
          write((r, f) => {
            const key = 'diary:' + localId()
            r.set(key, {
              key,
              kind: 'diary',
              film: f.key,
              date,
              rewatch: repeat,
              rating: f.rating,
              updated: Date.now(),
              manual: true,
            })
            r.set(f.key, { ...f, watched: true, manual: true })
          }).then((saved) => {
            if (saved) setDate('')
          })
        }
      >
        Log viewing
      </button>
      <label>
        Add to exhibition
        <select
          value=""
          onChange={(e) => {
            const key = e.target.value
            void write((r, f) => {
              const c = r.get(key)
              if (
                c?.kind === 'collection' &&
                !c.items.some((i) => {
                  const existing = r.get(i.film)
                  return (
                    i.film === f.key ||
                    (f.tmdb && existing?.kind === 'film' && existing.tmdb === f.tmdb)
                  )
                })
              )
                r.set(key, {
                  ...c,
                  manual: true,
                  updated: Date.now(),
                  items: [...c.items, { film: f.key, note: '' }],
                })
            })
          }}
        >
          <option value="">Choose collection</option>
          {rows
            .filter((r) => r.kind === 'collection')
            .map((c) => (
              <option key={c.key} value={c.key}>
                {c.title}
              </option>
            ))}
        </select>
      </label>
      <p role="status">{msg}</p>
    </details>
  )
}
export function FilmEditor({ detail, mode }: { detail: Film; mode: Mode }) {
  const { rows } = useRecords(mode)
  const candidates = rows.filter((r) => r.kind === 'film').filter((r) => r.tmdb === detail.id)
  const f = candidates.find((r) => r.watched) ?? candidates.find((r) => r.saved) ?? candidates[0]
  return (
    <Editor
      key={detail.id}
      rows={rows}
      film={f?.kind === 'film' ? f : fromSummary(detail)}
      detail={detail}
      mode={mode}
    />
  )
}
