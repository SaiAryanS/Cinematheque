import { lazy, Suspense, useMemo, useState, useRef, useLayoutEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { annual, type ArchiveData } from './annual'
import { change } from './store'
import { Picture } from './Picture'
import { Chapters, chapters } from './Chapters'
import './wrapped.css'
const Artwork = lazy(() => import('./Artwork'))
export default function Yearbook(props: ArchiveData) {
  const { diary, films, meta, rows, mode } = props
  const [params, setParams] = useSearchParams()
  const years = useMemo(
    () =>
      [...new Set(diary.filter((e) => !e.deleted).map((e) => e.date.slice(0, 4)))].sort().reverse(),
    [diary],
  )
  const now = String(new Date().getFullYear())
  const requested = params.get('year') ?? ''
  const year = /^\d{4}$/.test(requested) ? requested : years.includes(now) ? now : (years[0] ?? '')
  const book = useMemo(() => annual(films, diary, meta, year), [films, diary, meta, year])
  const view = params.get('view') ?? ''
  const studio = params.get('studio')
  const [page, turn] = useState(0)
  const [message, say] = useState('')
  const frame = useRef<HTMLDivElement>(null)
  const show = view === 'show' && !studio && !!book
  const overview = view === 'overview'
  useLayoutEffect(() => {
    if (!show) return
    const id = requestAnimationFrame(() => {
      frame.current?.focus({ preventScroll: true })
      frame.current?.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(id)
  }, [show, page, year])
  const pref = rows.find((r) => r.kind === 'annual' && r.year === year)
  const original = pref?.kind === 'annual' ? book?.lookup.get(pref.film) : undefined
  const pick =
    original &&
    book?.data.watched.find((f) => f.key === original.key || (f.tmdb && f.tmdb === original.tmdb))
  function choose(film: string) {
    const key = 'annual:' + year
    say('Saving…')
    void change(
      mode,
      (r) => {
        if (film) r.set(key, { kind: 'annual', year, key, film, updated: Date.now(), manual: true })
        else r.delete(key)
      },
      [key],
    )
      .then(() => say(film ? 'Selection saved locally.' : 'Selection cleared.'))
      .catch(() => say('Could not save this choice.'))
  }
  const selector = years.length > 0 && (
    <label className="wr-select">
      Diary year{' '}
      <select
        value={year}
        onChange={(e) => {
          turn(0)
          say('')
          setParams({ ...Object.fromEntries(params), year: e.target.value })
        }}
      >
        {!years.includes(year) && <option value={year}>{year} · No entries</option>}
        {years.map((y) => (
          <option value={y} key={y}>
            {y}
            {y === now ? ' · Year to date' : ''}
          </option>
        ))}
      </select>
    </label>
  )
  const studioLink = (
    <Link to={'?studio=' + (book ? 'wrapped' : 'cinematic-dna') + '&year=' + year}>
      Create shareable artwork ↗
    </Link>
  )
  if (studio !== null)
    return (
      <div className="wr paper">
        <nav className="wr-nav">
          <Link to={'?year=' + year}>← Annual retrospective</Link>
        </nav>
        <Suspense fallback={<p>Preparing the studio…</p>}>
          <Artwork
            key={studio + ':' + (params.get('collection') ?? '')}
            selector={selector}
            year={year}
            archive={props}
            book={book}
            pick={pick}
            template={studio}
            collection={params.get('collection')}
          />
        </Suspense>
      </div>
    )
  const images = book?.data.watched
    .map((f) => meta.get(f.tmdb ?? 0))
    .filter((m) => m?.backdrop || m?.poster)
  const hero =
    [pick, book && book.lookup.get(book.first.film), book && book.lookup.get(book.latest.film)]
      .map((f) => meta.get(f?.tmdb ?? 0))
      .find((m) => m?.backdrop) ?? images?.find((m) => m?.backdrop)
  const open = (view: string) => {
    turn(0)
    setParams({ year, view })
  }
  const controls = book && (
    <Chapters
      key={year}
      book={book}
      meta={meta}
      pick={pick}
      choose={choose}
      message={message}
      page={show ? page : undefined}
    />
  )
  function move(n: number) {
    turn(Math.max(0, Math.min(n, chapters.length - 1)))
  }
  if (show && book)
    return (
      <div
        className="wr wr-screen"
        tabIndex={-1}
        ref={frame}
        aria-label="Annual retrospective"
        role="region"
        onKeyDown={(e) => {
          if (
            e.altKey ||
            e.ctrlKey ||
            e.metaKey ||
            e.defaultPrevented ||
            (e.target as Element).closest('input,select,textarea,summary,[role=button]')
          )
            return
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault()
            move(page + (e.key === 'ArrowRight' ? 1 : -1))
          }
          if (e.key === 'Escape') open('overview')
        }}
      >
        <nav className="wr-nav">
          <button onClick={() => open('overview')}>← Exit to annual overview</button>
          <span aria-live="polite">
            {year} {book.ytd ? '· Year to date ' : ''} / {page + 1} of 9 · {chapters[page]}
          </span>
          <div>
            <button disabled={!page} onClick={() => move(page - 1)}>
              ← Previous
            </button>
            <button onClick={() => move(page === 8 ? 0 : page + 1)}>
              {page === 8 ? 'Replay ↺' : 'Next →'}
            </button>
          </div>
        </nav>
        <progress value={page + 1} max={9} aria-label="Chapter progress" />
        {controls}
        <nav className="wr-nav">
          {studioLink}
          <button onClick={() => move(page === 8 ? 0 : page + 1)}>
            {page === 8 ? 'Replay retrospective' : 'Next chapter →'}
          </button>
        </nav>
      </div>
    )
  return (
    <div className="wr">
      {!overview || !book ? (
        <header className="wr-entrance">
          {hero ? (
            <Picture format="hero" path={hero.backdrop} />
          ) : (
            <div className="wr-collage" aria-hidden="true">
              {images?.slice(0, 4).map((m) => (
                <Picture key={m?.id} format="poster" eager slot="25vw" path={m?.poster} />
              ))}
            </div>
          )}
          <div>
            <p className="wr-label">Cinematheque / The Annual Retrospective</p>
            <h1>A year remembered in frames.</h1>
            <p>
              {book
                ? 'A retrospective drawn from the screenings you recorded in your diary.'
                : 'Your retrospective begins with a dated diary entry.'}
            </p>
            {book ? (
              <>
                <strong>{year}</strong>
                {book.ytd && <span className="wr-label">Year to date</span>}
                {selector}
                <div className="wr-actions">
                  <button onClick={() => open('show')}>Begin your retrospective →</button>
                  <button onClick={() => open('overview')}>Explore annual statistics</button>
                  {studioLink}
                </div>
              </>
            ) : (
              <>
                <p>
                  {year && 'No recorded viewings for ' + year + '. '}Undated watched films stay in
                  your Library.
                </p>
                {selector}
                <div className="wr-actions">
                  <Link to="/archive/diary">Open diary →</Link>
                  {studioLink}
                </div>
              </>
            )}
          </div>
        </header>
      ) : (
        <>
          <nav className="wr-nav">
            <Link to={'?year=' + year}>← Wrapped</Link>
            {selector}
            <button onClick={() => open('show')}>Begin your retrospective →</button>
            {studioLink}
          </nav>
          <h1 className="wr-overview">
            {year} · {book.ytd ? 'Year to date' : 'In recorded frames'}
          </h1>
          {controls}
          <nav className="wr-nav">
            <Link to={'?year=' + year}>← Wrapped</Link>
            {studioLink}
          </nav>
        </>
      )}
    </div>
  )
}
