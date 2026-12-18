import { Diary } from './Diary'
import { Attribution } from '../../shared/ui/Attribution'
import { lazy, Suspense, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import { useRequest } from '../../data/films'
import type { Mode, Status } from '../../types/films'
import { change, useRecords, type Identity, type Entry } from './store'
import { Transfer } from './Transfer'
import { Catalogue } from './Catalogue'
import { Portrait } from './Portrait'
import { start, useQueue } from './queue'
import { plan } from './match'
import { CatalogueStatus } from './CatalogueStatus'
import './personal.css'
import { Overview } from './Overview'
import './overview.css'
const Yearbook = lazy(() => import('./Yearbook'))
const Collections = lazy(() => import('./Collections'))
const Exploration = lazy(() => import('./Exploration'))
const sections = [
  'Library',
  'Diary',
  'Watchlist',
  'DNA',
  'Atlas',
  'Passport',
  'Exhibitions',
  'Wrapped',
  'Settings',
] as const
function Room({ mode, unavailable }: { mode: Mode; unavailable: boolean }) {
  const { section = 'home' } = useParams(),
    { rows, error } = useRecords(mode)
  const films = useMemo(() => rows.filter((r) => r.kind === 'film'), [rows]),
    diary = useMemo(
      () =>
        rows
          .filter((r): r is Entry => r.kind === 'diary' && !r.deleted)
          .sort((a, b) => b.date.localeCompare(a.date)),
      [rows],
    ),
    meta = useMemo(
      () => new Map(rows.filter((r) => r.kind === 'meta').map((r) => [r.id, r])),
      [rows],
    )
  const catalogue = section === 'library' || section === 'watchlist'
  const journal = section === 'diary'
  const exploration = section === 'atlas' || section === 'passport'
  const { hash, key } = useLocation()
  const [msg, say] = useState(''),
    job = useQueue((state) => state[mode])
  const running = job.phase === 'running'
  const profile = rows.find((r) => r.kind === 'profile')
  function begin(retryOnly = false, priority?: Identity[]) {
    const queue = plan(
      films,
      meta,
      priority ?? films.filter((f) => f.liked).slice(0, 5),
      diary.map((e) => e.film),
      retryOnly,
    )
    void start(mode, queue, meta, retryOnly)
  }
  const panel = <CatalogueStatus rows={rows} mode={mode} films={films} meta={meta} begin={begin} />
  if (section === 'dna' && hash === '#personal-atlas')
    return <Navigate replace to="/archive/atlas" />
  return (
    <article className="personal-archive" data-wing={section}>
      <title>
        {section === 'settings'
          ? 'Archive Settings'
          : section === 'atlas'
            ? 'Personal Atlas'
            : section === 'passport'
              ? 'Museum Passport'
              : section === 'exhibitions'
                ? 'Personal Exhibitions'
                : section === 'wrapped'
                  ? 'Cinematic Wrapped'
                  : 'Personal Archive'}
        {' — Cinematheque'}
      </title>
      <nav aria-label="Personal archive" className="wing-nav">
        <Link to="/lobby" className="wing-return">
          ← Museum
        </Link>
        {['Home', ...sections].map((s) => (
          <Link
            key={s}
            aria-current={section === s.toLowerCase() ? 'page' : undefined}
            to={'/archive' + (s === 'Home' ? '' : '/' + s.toLowerCase())}
          >
            {s === 'Home' ? 'Overview' : s === 'DNA' ? 'Cinematic DNA' : s}
          </Link>
        ))}
      </nav>
      {!error && unavailable && section !== 'wrapped' && (
        <p role="alert">
          Could not reach the film catalogue. Local records remain available if stored in this
          browser.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {exploration && (
        <Suspense fallback={<p role="status">Opening the collection…</p>}>
          <Exploration
            key={key}
            films={films}
            meta={meta}
            diary={diary}
            mode={mode}
            passport={section === 'passport'}
            running={running}
          />
        </Suspense>
      )}
      {section === 'home' && (
        <Overview
          films={films}
          diary={diary}
          meta={meta}
          rows={rows}
          name={profile?.name}
          status={panel}
        />
      )}
      {section === 'settings' && (
        <div className="archive-settings paper">
          <header>
            <p className="label">The Personal Archive / 09</p>
            <h1>Archive settings.</h1>
          </header>
          <section>
            <h2>Personal preferences</h2>
            <div>
              <label>
                Display name
                <input
                  type="text"
                  key={profile?.name}
                  defaultValue={profile?.name}
                  onBlur={(e) =>
                    change(mode, (r) =>
                      r.set('profile:me', {
                        ...profile,
                        key: 'profile:me',
                        kind: 'profile',
                        manual: true,
                        updated: Date.now(),
                        name: e.target.value,
                      }),
                    ).catch(() => say('Could not save name.'))
                  }
                />
              </label>
              <p>
                Your name appears in the collection register. Changes save when you leave the field.
              </p>
              {msg && <p role="alert">{msg}</p>}
            </div>
          </section>
          <Transfer rows={rows} mode={mode}>
            <section>
              <h2>Catalogue matching and enrichment</h2>
              <div>
                {films.length ? (
                  panel
                ) : (
                  <p>Save or import a film to match titles and retrieve artwork and credits.</p>
                )}
              </div>
            </section>
          </Transfer>
        </div>
      )}
      {catalogue && (
        <Catalogue
          key={key}
          mode={mode}
          watchlist={section === 'watchlist'}
          films={films}
          rows={rows}
          meta={meta}
          diary={diary}
          begin={begin}
        />
      )}
      {journal && <Diary mode={mode} diary={diary} films={films} meta={meta} />}
      {section === 'wrapped' && (
        <Suspense fallback={<p role="status">Opening the retrospective…</p>}>
          <Yearbook films={films} diary={diary} meta={meta} mode={mode} rows={rows} />
        </Suspense>
      )}
      {section === 'dna' && (
        <Portrait
          films={films}
          diary={diary}
          meta={meta}
          live={mode === 'live'}
          running={running}
        />
      )}
      {section === 'exhibitions' && (
        <Suspense fallback={<p role="status">Opening exhibitions…</p>}>
          <Collections films={films} meta={meta} rows={rows} mode={mode} />
        </Suspense>
      )}
    </article>
  )
}
export default function Personal() {
  const status = useRequest<Status>('status')
  if (!status.data && !status.error) return <p role="status">Opening archive…</p>
  return (
    <>
      <Room
        unavailable={!!status.error}
        key={status.data?.mode ?? 'live'}
        mode={status.data?.mode ?? 'live'}
      />
      {status.data?.mode === 'live' && <Attribution />}
    </>
  )
}
