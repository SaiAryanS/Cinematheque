import { useState, useRef, useEffect, type ReactNode } from 'react'
import type { Film, Mode, Summary } from '../../types/films'
import { sourceConflicts, rank, evidence } from './evidence'
import { museumChoice, detail, resolveFilm, candidatesFor, completeMetadata } from './match'
import { change, fromSummary, metadata, type Identity, type Row, type Metadata } from './store'
import { start, useQueue } from './queue'
import { reconcile, type Group } from './reconcile'
import { Poster } from './Picture'

export function ReviewDialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog className="shelf-dialog match-review" ref={ref} aria-label={title} onCancel={close}>
      <div>
        <button onClick={close}>Close</button>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  )
}

type Props = { mode: Mode; meta: Map<number, Metadata> }
function Candidates({
  film,
  mode,
  meta,
  next,
  defer,
}: { film: Identity; next: () => void; defer: () => void } & Props) {
  const [query, set] = useState(film.title)
  const [request, run] = useState({
    title: film.title,
    year: film.year ?? undefined,
    manual: false,
  })
  const [choices, list] = useState<
    (Summary & { directors?: { name: string }[]; alternateTitles?: string[] })[]
  >([])
  const [message, say] = useState('')
  const [busy, work] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    anchor.current?.focus()
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      list([])
      say('Finding candidates…')
      const known = !request.manual && (mode === 'live' ? museumChoice(film) : undefined)
      const preferred = !request.manual && (known || film.suggestion)
      let candidates: Summary[]
      if (preferred) {
        const cached = meta.get(preferred.id)
        candidates =
          cached && completeMetadata(cached)
            ? [{ ...cached, poster: cached.poster ? { path: cached.poster } : null }]
            : [await detail(preferred.id, signal)]
      } else {
        const page = await candidatesFor(mode, request.title, signal, request.year)
        const options =
          page.films.length || !request.year
            ? page
            : await candidatesFor(mode, request.title, signal)
        candidates = options.films
      }
      const top = rank(film, candidates).slice(0, 5)
      const results: (Summary & { directors?: { name: string }[]; alternateTitles?: string[] })[] =
        []
      for (const { c } of top) {
        signal.throwIfAborted()
        const cached = meta.get(c.id)
        if (cached && completeMetadata(cached)) results.push({ ...c, directors: cached.directors })
        else {
          try {
            const full =
              'crew' in c && Array.isArray(c.crew) ? (c as Film) : await detail(c.id, signal)
            results.push({ ...full, directors: full.crew.filter((d) => d.role === 'Director') })
          } catch (e) {
            signal.throwIfAborted()
            if (e instanceof Error && 'status' in e && e.status === 429) throw e
            results.push(c)
          }
        }
      }
      if (!signal.aborted) {
        list(rank(film, results).map((r) => r.c))
        say(results.length ? '' : 'No candidates found. Try a different title.')
      }
    }
    void load().catch(() => {
      if (!signal.aborted) say('Search unavailable. Try again later.')
    })
    return () => controller.abort()
  }, [film, request, meta, mode])
  return (
    <>
      <div className="shelf-draw">
        <button ref={anchor} disabled={busy} onClick={defer}>
          Skip
        </button>
        <button disabled={busy} onClick={next}>
          Next unresolved film →
        </button>
      </div>
      <div className="match-columns">
        <section>
          <h3>Imported film</h3>
          <p aria-live="polite">
            {film.title} · {film.year ?? 'Unknown year'}
            <br />
            {film.uri}
            <br />
            {film.director} {film.language}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (query.trim()) run({ title: query.trim(), year: undefined, manual: true })
            }}
          >
            <label>
              Title across all years
              <input value={query} maxLength={100} onChange={(e) => set(e.target.value)} />
            </label>
            <button disabled={busy}>Search manually</button>
          </form>
        </section>
        <section>
          <h3>TMDB candidates</h3>
          <p role="status">{message}</p>
          {choices.map((c) => (
            <article className="shelf-selection" key={c.id}>
              <Poster film={fromSummary(c)} m={metadata(c)} slot="110px" />
              <div>
                <b>
                  {c.title} · {c.year ?? 'Unknown year'}
                </b>
                <p>
                  {c.original} · {c.language ?? 'Language unknown'}
                  <br />
                  {c.directors?.map((d) => d.name).join(', ') || 'Director unavailable'}
                </p>
                <p>
                  {evidence(film, c).reason} · TMDB {c.id}
                </p>
                <button
                  disabled={busy}
                  onClick={async () => {
                    work(true)
                    try {
                      await resolveFilm(mode, film, c.id, true)
                      next()
                    } catch {
                      say('Unable to save this match. Check the record and retry.')
                    } finally {
                      work(false)
                    }
                  }}
                >
                  Confirm match · {c.title}
                </button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </>
  )
}

export function MatchReview({
  films,
  unresolved,
  mode,
  meta,
}: Props & { films: Identity[]; unresolved: Identity[] }) {
  const running = useQueue((s) => s[mode].phase === 'running')
  const [skipped, skip] = useState<string[]>([])
  const pending = unresolved.filter((f) => !skipped.includes(f.key))
  const [key, select] = useState('')
  const [msg, say] = useState('')
  const active = pending.find((f) => f.key === key) ?? pending[0]
  const conflict = sourceConflicts(films)
  const proposals =
    mode === 'live'
      ? unresolved.flatMap((f) => {
          const c = museumChoice(f)
          return c && !conflict(f) && !f.suggestion ? [{ f, c }] : []
        })
      : []
  async function approve() {
    if (!confirm('Confirm all ' + proposals.length + ' museum matches shown here?')) return
    const work: Identity[] = []
    try {
      await change(mode, (rows) => {
        const current = Array.from(rows.values()).filter((r) => r.kind === 'film')
        const uncertain = sourceConflicts(current)
        for (const { f, c } of proposals) {
          const old = rows.get(f.key)
          if (old?.kind !== 'film' || JSON.stringify(old) !== JSON.stringify(f) || uncertain(old))
            throw Error('Changed')
          const mapped: Identity = { ...old, status: 'confirmed', tmdb: c.id, failed: false }
          rows.set(f.key, mapped)
          if (!completeMetadata(meta.get(c.id))) work.push(mapped)
        }
      })
      say(proposals.length + ' museum matches confirmed.')
      void start(mode, work, meta)
    } catch {
      say('Could not confirm. Reopen review to check the current records.')
    }
  }
  if (running)
    return (
      <p role="status">
        {msg} Enrichment is running. Close this window and return when it finishes.
      </p>
    )
  return (
    <>
      <p role="status">{msg}</p>
      {!!proposals.length && (
        <details>
          <summary>{proposals.length} verified museum suggestions</summary>
          {proposals.map(({ f, c }) => (
            <p key={f.key}>
              {f.title} ({f.year}) → {c.title} ({c.year}) · TMDB {c.id} · {evidence(f, c).reason}
            </p>
          ))}
          <button onClick={approve}>Confirm all listed museum matches</button>
        </details>
      )}
      {active ? (
        <>
          <p>{unresolved.length} unresolved</p>
          <Candidates
            key={active.key}
            film={active}
            mode={mode}
            meta={meta}
            defer={() => skip([...skipped, active.key])}
            next={() => select(pending[(pending.indexOf(active) + 1) % pending.length]!.key)}
          />
        </>
      ) : pending.length === 0 && unresolved.length ? (
        <button onClick={() => skip([])}>Return to skipped films</button>
      ) : (
        <p>No unresolved films.</p>
      )}
    </>
  )
}

export function DuplicateReview({
  rows,
  groups,
  mode,
  total,
}: {
  rows: Row[]
  groups: Group[]
  mode: Mode
  total: number
}) {
  const [message, say] = useState('')
  const [busy, work] = useState(false)
  const verified = groups.filter((g) => g.verified)
  const ready = verified.filter((g) => g.bulk)
  const diary = new Map<string, ReactNode[]>()
  for (const d of rows)
    if (d.kind === 'diary' && !d.deleted) {
      const list = diary.get(d.film) ?? []
      list.push(
        <p key={d.key}>
          Diary · {d.date} · {d.rating ?? 'Unrated'} · {d.review}
        </p>,
      )
      diary.set(d.film, list)
    }
  const size = (selection: Group[]) => selection.reduce((n, g) => n + g.members.length - 1, 0)
  async function apply(selection: Group[], individual = false) {
    const count = size(selection)
    if (
      !confirm(
        'Reconcile ' +
          count +
          ' records into the proposed identities? The catalogue will contain ' +
          (total - count) +
          ' films. This replaces the previous recovery snapshot.',
      )
    )
      return
    work(true)
    try {
      await reconcile(mode, rows, selection, individual)
      say(count + ' records reconciled. Download the recovery copy in Settings.')
    } catch {
      say('No changes applied. Reopen the preview and check available storage.')
    } finally {
      work(false)
    }
  }
  return (
    <>
      <p role="status">{message}</p>
      <p>
        {verified.length} verified groups · {groups.length - verified.length} uncertain groups.
        {ready.length} ready for bulk reconciliation · {verified.length - ready.length} verified
        groups need personal review. Bulk reconciliation takes the catalogue from {total} to{' '}
        {total - size(ready)} films.
      </p>
      <p>
        All viewings stay separate. Likes, watched and watchlist flags are combined. The chosen
        record supplies the primary rating and review when present. Other values remain in the
        merged record and JSON export.
      </p>
      <p>
        Each operation saves the previous archive locally. Download it in Settings before another
        merge.
      </p>
      {!!ready.length && (
        <button disabled={busy} onClick={() => apply(ready)}>
          Reconcile verified duplicates ({ready.length})
        </button>
      )}
      {groups.map((g) => (
        <details key={g.members[0]!.key}>
          <summary>
            {g.bulk ? 'Verified' : g.verified ? 'Verified · personal review' : 'Review identity'} · {g.members[0]!.title} · {g.evidence}
          </summary>
          <p>{g.issues.join(' · ')}</p>
          {g.members.map((f, i) => (
            <section key={f.key}>
              <b>
                {i === 0 ? 'Proposed record · ' : ''}
                {f.title} ({f.year})
              </b>
              <p>
                {f.key} · {f.uri} · TMDB {f.tmdb ?? 'unknown'} · {f.status}
              </p>
              <p>
                {f.watched && 'Watched · '}
                {f.saved && 'Watchlist · '}
                {f.liked && 'Liked · '}
                {f.rating ?? 'Unrated'} · {f.review || 'No review'}
              </p>
              {diary.get(f.key) ?? <p>No diary entries</p>}
              {!g.blocked && (
                <button
                  disabled={busy}
                  onClick={() =>
                    apply([{ ...g, members: [f, ...g.members.filter((o) => o !== f)] }], true)
                  }
                >
                  Same film · keep this record ({total - g.members.length + 1} films after merge)
                </button>
              )}
            </section>
          ))}
        </details>
      ))}
    </>
  )
}
