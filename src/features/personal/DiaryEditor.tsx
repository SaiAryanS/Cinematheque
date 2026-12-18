import { useEffect, useMemo, useRef, useState } from 'react'
import type { Mode, Summary } from '../../types/films'
import { Poster } from './Picture'
import { RecordDialog } from './Catalogue'
import {
  change,
  fromSummary,
  localId,
  mapped,
  metadata,
  type Entry,
  type Identity,
  type Metadata,
} from './store'
import { exact, search } from './match'

export type Draft = { entry?: Entry; date: string; field?: string }
export function DiaryEditor({
  draft,
  films,
  meta,
  mode,
  close,
  done,
}: {
  draft: Draft
  films: Identity[]
  meta: Map<number, Metadata>
  mode: Mode
  close: () => void
  done: (message: string, date?: string) => void
}) {
  const { entry } = draft
  const [key, select] = useState(entry?.film)
  const [remote, choose] = useState<Summary>()
  const [query, type] = useState('')
  const [hits, results] = useState<Summary[]>([])
  const [limit, more] = useState(12)
  const [date, setDate] = useState(draft.date)
  const [rating, rate] = useState(entry?.rating)
  const [repeat, mark] = useState(entry?.rewatch ?? false)
  const [review, write] = useState(entry?.review ?? '')
  const [msg, say] = useState('')
  const [busy, saving] = useState(false)
  const request = useRef<AbortController | null>(null)
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (draft.field)
      form.current?.querySelector<HTMLElement>('[name="' + draft.field + '"]')?.focus()
    return () => request.current?.abort()
  }, [draft.field])
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase()
    return films
      .filter((f) =>
        [f.title, meta.get(f.tmdb ?? 0)?.original].some((t) => t?.toLowerCase().includes(term)),
      )
      .sort((a, b) => a.title.localeCompare(b.title))
  }, [films, query, meta])
  const selected = films.find((f) => f.key === key) ?? (remote ? fromSummary(remote) : undefined)
  const possible = remote ? films.filter((f) => !f.tmdb && exact(f, [remote]).length > 0) : []
  const art = meta.get(selected?.tmdb ?? 0) ?? (remote ? metadata(remote) : undefined)
  function resetSearch() {
    request.current?.abort()
    results([])
    say('')
    more(12)
  }
  async function find() {
    resetSearch()
    const ctrl = new AbortController()
    request.current = ctrl
    say('Searching the catalogue…')
    try {
      const response = await search(query.trim(), ctrl.signal)
      if (ctrl.signal.aborted) return
      results(response.films)
      say(
        response.films.length
          ? 'Choose the film and check its release year.'
          : 'No matches. Try a different title.',
      )
    } catch {
      if (!ctrl.signal.aborted) say('Catalogue unavailable. You can still choose a personal film.')
    }
  }
  async function save(remove = false) {
    if (busy || !selected) return
    if (
      remove &&
      !confirm(
        'Delete this viewing and its diary review? The film and all other viewings will stay in your archive.',
      )
    )
      return
    saving(true)
    try {
      await change(
        mode,
        (records) => {
          const fields = {
            date,
            rating,
            rewatch: repeat,
            review,
            manual: true,
            updated: Date.now(),
          }
          if (entry) {
            const current = records.get(entry.key)
            if (current?.kind !== 'diary' || current.deleted || current.updated !== entry.updated)
              throw Error()
            records.set(
              entry.key,
              remove
                ? { ...current, deleted: true, manual: true, updated: Date.now() }
                : { ...current, ...fields },
            )
            return
          }
          const film = remote ? mapped(records, remote) : records.get(selected.key)
          if (film?.kind !== 'film') throw Error()
          if (remote) {
            const summary = metadata(remote)
            if (!records.has(summary.key)) records.set(summary.key, summary)
          }
          if (!film.watched)
            records.set(film.key, { ...film, watched: true, manual: true, updated: Date.now() })
          const id = 'diary:' + localId()
          records.set(id, { kind: 'diary', key: id, film: film.key, ...fields })
        },
        entry ? [entry.key] : undefined,
      )
      done(
        remove ? 'Viewing deleted.' : entry ? 'Viewing updated.' : 'Viewing recorded.',
        remove ? undefined : date,
      )
    } catch {
      saving(false)
      say('Unable to save. Close and reopen the entry to check for changes.')
    }
  }
  return (
    <RecordDialog
      close={() => {
        if (!busy) close()
      }}
    >
      <div className="journal-editor">
        <p className="label">Viewing diary</p>
        <h2 id="record-title">{entry ? 'Edit viewing' : 'Log a film'}</h2>
        {!selected ? (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (query.trim()) void find()
              }}
            >
              <label>
                Film title
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    type(e.target.value)
                    resetSearch()
                  }}
                  placeholder="Find a personal film or search the catalogue"
                />
              </label>
              <button disabled={!query.trim()}>Search catalogue</button>
              <p>Only your search title goes to the catalogue service.</p>
            </form>
            <p role="status">{msg}</p>
            {hits.length > 0 && <h3>Catalogue results</h3>}
            {hits.map((s) => (
              <button
                className="journal-result"
                key={s.id}
                onClick={() => {
                  const known = films.find((f) => f.tmdb === s.id)
                  resetSearch()
                  select(known?.key)
                  choose(known ? undefined : s)
                }}
              >
                <Poster film={fromSummary(s)} m={metadata(s)} list />
                <span>
                  {s.title} {s.year} <small>{s.original}</small>
                </span>
              </button>
            ))}
            <h3>Personal films</h3>
            {matches.slice(0, limit).map((f) => (
              <button
                className="journal-result"
                key={f.key}
                onClick={() => {
                  resetSearch()
                  select(f.key)
                }}
              >
                <Poster film={f} m={meta.get(f.tmdb ?? 0)} list />
                <span>
                  {f.title} {f.year}
                </span>
              </button>
            ))}
            {!matches.length && <p>No personal films found.</p>}
            {matches.length > limit && (
              <button onClick={() => more(limit + 24)}>Show more personal films</button>
            )}
          </>
        ) : (
          <>
            <div className="shelf-selection">
              <Poster film={selected} m={art} />
              <div>
                <h3>{selected.title}</h3>
                <p>{selected.year}</p>
                {!entry && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      choose(undefined)
                      select(undefined)
                    }}
                  >
                    Change film
                  </button>
                )}
              </div>
            </div>
            {possible.length > 0 && (
              <div>
                <p>
                  Your archive has an unmatched film with this title and year. Choose the existing
                  record if it is the same film.
                </p>
                {possible.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => {
                      select(f.key)
                      choose(undefined)
                    }}
                  >
                    Use {f.title} · {f.year}
                  </button>
                ))}
              </div>
            )}
            <form
              ref={form}
              onSubmit={(e) => {
                e.preventDefault()
                void save()
              }}
            >
              <fieldset disabled={busy}>
                <label>
                  Viewing date
                  <input
                    name="date"
                    type="date"
                    required
                    min="0001-01-01"
                    max="9999-12-31"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
                <fieldset className="shelf-rating">
                  <legend>Diary rating · {rating ? rating + ' / 5' : 'Unrated'}</legend>
                  <div>
                    {Array.from({ length: 10 }, (_, i) => (
                      <label key={i} data-lit={(rating ?? 0) >= (i + 1) / 2}>
                        <input
                          name="rating"
                          type="radio"
                          aria-label={(i + 1) / 2 + ' stars'}
                          checked={rating === (i + 1) / 2}
                          onChange={() => rate((i + 1) / 2)}
                        />
                        <span aria-hidden="true">★</span>
                      </label>
                    ))}
                  </div>
                  <button type="button" disabled={!rating} onClick={() => rate(undefined)}>
                    Clear rating
                  </button>
                </fieldset>
                <label>
                  <input
                    type="checkbox"
                    name="rewatch"
                    checked={repeat}
                    onChange={(e) => mark(e.target.checked)}
                  />{' '}
                  This was a rewatch
                </label>
                <label>
                  Viewing review{' '}
                  <textarea
                    name="review"
                    placeholder="What stayed with you?"
                    value={review}
                    onChange={(e) => write(e.target.value)}
                  />
                </label>
                <button className="journal-save">{busy ? 'Saving…' : 'Save viewing'}</button>
                {entry && (
                  <button type="button" name="delete" onClick={() => void save(true)}>
                    Delete viewing
                  </button>
                )}
              </fieldset>
            </form>
          </>
        )}
        {selected && <p role="status">{msg}</p>}
      </div>
    </RecordDialog>
  )
}
