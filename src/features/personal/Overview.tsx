import { FilmPrint, Picture, Poster } from './Picture'
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { easeOut, timing } from '../../shared/motion/timing'
import { useReducedMotion } from '../../shared/motion/useReducedMotion'
import { frames } from '../../mocks/frames'
import { exhibitions } from '../museum/content'
import land from '../atlas/land.svg'
import { analyse, mean } from './analysis'
import { Fingerprint, fingerprintValues } from './Fingerprint'
import { museum } from './match'
import type { Entry, Identity, Metadata, Row } from './store'

type ArtworkMap = Map<number, Metadata>
const rooms = (
  [
    ['/directors', 'The Director’s Room', frames[1].src],
    ['/timeline', 'Cinema Through Time', frames[2].src],
    ['/atlas', 'Cinematic Atlas', land],
    ['/exhibitions', 'Curated exhibitions', exhibitions[0]!.src],
  ] as const
).map(([route, title, src]) => ({
  route,
  title,
  src,
  ids: museum.filter((m) => m.path.startsWith(route)).flatMap((m) => m.films.map((f) => f.id)),
}))

function Reveal({ children, className }: { children: ReactNode; className: string }) {
  const reduced = useReducedMotion()
  return (
    <motion.section
      className={className}
      initial={false}
      whileInView={reduced ? undefined : { y: [12, 0], opacity: [0.7, 1] }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: timing.text, ease: easeOut }}
    >
      {children}
    </motion.section>
  )
}

function recordLink(f: Identity) {
  return f.tmdb ? { to: '/films/' + f.tmdb } : { to: '/archive/library', state: { record: f.key } }
}
const yearOf = (f: Identity) => (f.year ? ' · ' + f.year : '')
const stars = (rating?: number) => (rating ? '★ ' + rating + ' / 5' : '')
const distinction = (f: Identity) =>
  [f.liked ? 'Liked' : 'Highly rated', stars(f.rating)].filter(Boolean).join(' · ')
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

function Print({ film, entry, meta }: { film: Identity; entry?: Entry; meta: ArtworkMap }) {
  return (
    <FilmPrint film={film} m={meta.get(film.tmdb ?? 0)} className="folio-print">
      {entry && (
        <time className="label" dateTime={entry.date}>
          {dateFormat.format(new Date(entry.date))}
        </time>
      )}
      <strong>{film.title}</strong>
      <small>
        {[
          film.year ?? meta.get(film.tmdb ?? 0)?.year,
          film.saved ? 'Saved' : '',
          entry ? stars(entry.rating) : distinction(film),
          entry?.rewatch ? 'Rewatch' : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </small>
    </FilmPrint>
  )
}

function duration(minutes: number, known: number, total: number) {
  if (!known) return 'Unknown'
  return (
    Math.floor(minutes / 60).toLocaleString('en-GB') +
    'h ' +
    (minutes % 60) +
    'm · ' +
    known +
    ' of ' +
    total +
    ' known'
  )
}

export function Overview({
  films,
  diary,
  meta,
  rows,
  name,
  status,
}: {
  films: Identity[]
  diary: Entry[]
  meta: ArtworkMap
  rows: Row[]
  name?: string
  status: ReactNode
}) {
  const data = useMemo(() => analyse(films, diary, meta), [films, diary, meta])
  const { watched, ranked, affinities } = data
  const lookup = new Map(films.map((f) => [f.key, f]))
  const recent = diary.slice(0, 10)
  const backdrop = (f?: Identity) => meta.get(f?.tmdb ?? 0)?.backdrop
  const liked = new Set(films.filter((f) => f.liked).map((f) => f.tmdb ?? f.key))
  const ratings = new Map<number | string, number>()
  const favourites = new Map<number | string, Identity>()
  for (const f of [...films].sort((a, b) => a.updated - b.updated || a.key.localeCompare(b.key))) {
    const id = f.tmdb ?? f.key
    if (f.rating) ratings.set(id, f.rating)
    if (f.liked || f.rating) favourites.set(id, f)
  }
  const picks = [...favourites]
    .map(([id, f]) => ({ ...f, liked: liked.has(id), rating: ratings.get(id) }))
    .filter((f) => f.liked || (f.rating ?? 0) >= 4.5)
    .sort(
      (a, b) =>
        Number(b.liked) - Number(a.liked) ||
        (b.rating ?? 0) - (a.rating ?? 0) ||
        a.key.localeCompare(b.key),
    )
  const hero =
    recent.map((e) => lookup.get(e.film)).find((f) => backdrop(f)) ?? picks.find((f) => backdrop(f))
  const feature =
    picks.find((f) => f.key !== hero?.key && backdrop(f)) ??
    picks.find((f) => backdrop(f)) ??
    picks[0]
  const support = picks.filter((f) => f !== feature).slice(0, 4)
  const average = mean([...ratings.values()])
  const stats = [
    [watched.length, 'Unique watched films'],
    [diary.length, 'Recorded viewings'],
    [ratings.size, 'Rated films'],
    [average?.toFixed(2) ?? '—', 'Average rating / 5'],
    [liked.size, 'Liked films'],
    [new Set(films.filter((f) => f.saved).map((f) => f.tmdb ?? f.key)).size, 'Watchlist films'],
  ] as const
  const countries = ranked('Production countries').length
  const decades = ranked('Release decade').length
  const identity = affinities[0]
  const confirmed = new Set(
    watched
      .filter(
        (f) =>
          f.tmdb &&
          (f.status === 'confirmed' || (f.status === 'automatic' && meta.get(f.tmdb)?.enriched)),
      )
      .map((f) => f.tmdb),
  )
  const collections = rows
    .filter((r) => r.kind === 'collection')
    .sort((a, b) => b.updated - a.updated)
  const collection = collections[0]
  const cover =
    collection &&
    [collection.cover, ...collection.items.map((i) => i.film)]
      .map((k) => backdrop(lookup.get(k ?? '')))
      .find(Boolean)
  const year = diary[0]?.date.slice(0, 4)
  const annual = diary.filter((e) => year && e.date.startsWith(year))
  const still = annual.map((e) => backdrop(lookup.get(e.film))).find(Boolean)
  return (
    <>
      <header className="folio-hero">
        <Picture format="hero" path={backdrop(hero)} />
        <div className="folio-intro">
          <p className="label">The Personal Archive / Private Collection</p>
          <h1>
            A museum of
            <br />
            <em>your own.</em>
          </h1>
          <p>
            Every film leaves a trace. Every viewing becomes a memory. This is the cinema you carry
            with you.
          </p>
          <div className="folio-actions">
            <Link to="/archive/library">Explore my collection →</Link>
            <Link to="/archive/dna">Discover my cinematic DNA ↗</Link>
          </div>
        </div>
        {hero && (
          <Link className="folio-credit label" {...recordLink(hero)}>
            {hero.title}
            {yearOf(hero)}
          </Link>
        )}
      </header>
      <section className="folio-wall paper">
        <p className="label">01 / Collection register{name && ' · ' + name}</p>
        <h2>The collection in numbers.</h2>
        {films.length ? (
          <>
            <dl>
              {stats.map(([n, label]) => (
                <div key={label}>
                  <dt className="label">{label}</dt>
                  <dd>{typeof n === 'number' ? n.toLocaleString('en-GB') : n}</dd>
                </div>
              ))}
            </dl>
            <div className="folio-ledger">
              {data.knownViewings > 0 && (
                <p>
                  Recorded viewing time{' '}
                  <b>{duration(data.recordedMinutes, data.knownViewings, diary.length)}</b>
                </p>
              )}
              {data.coverage > 0 && (
                <p>
                  Unique film runtime <b>{duration(data.minutes, data.coverage, watched.length)}</b>
                </p>
              )}
              {countries > 0 && (
                <p>
                  Production countries <b>{countries}</b>
                </p>
              )}
              {decades > 0 && (
                <p>
                  Release decades <b>{decades}</b>
                </p>
              )}
            </div>
            {status}
          </>
        ) : (
          <p>
            Begin with <Link to="/films">a film you remember</Link>, or{' '}
            <Link to="/archive/settings">import your Letterboxd history →</Link>
          </p>
        )}
      </section>
      <Reveal className="folio-band folio-theatre">
        <div className="folio-heading">
          <div>
            <p className="label">02 / Viewing diary</p>
            <h2>Recently in the theatre.</h2>
          </div>
          <Link to="/archive/diary">Complete diary →</Link>
        </div>
        {recent.length ? (
          <div className="folio-strip" tabIndex={0} role="region" aria-label="Recent viewings">
            {recent.map((entry) => {
              const film = lookup.get(entry.film)
              return film && <Print key={entry.key} film={film} entry={entry} meta={meta} />
            })}
          </div>
        ) : (
          <p>Log a viewing date on a film’s personal record to start your filmstrip.</p>
        )}
      </Reveal>
      <Reveal className="folio-band paper">
        <div className="folio-heading">
          <div>
            <p className="label">03 / Personal favourites</p>
            <h2>The films that stayed.</h2>
          </div>
          <span>Liked or rated 4½ stars and above</span>
        </div>
        {feature ? (
          <div className="folio-gallery">
            <Link className="folio-feature" {...recordLink(feature)}>
              <Picture
                format="feature"
                path={backdrop(feature)}
                panoramic={!support.length}
                slot={support.length ? undefined : 'min(90vw,108rem)'}
                fallback={<Poster film={feature} m={meta.get(feature.tmdb ?? 0)} />}
              />
              <span className="label">{distinction(feature)}</span>
              <strong>{feature.title}</strong>
              <small>{feature.year ?? meta.get(feature.tmdb ?? 0)?.year}</small>
            </Link>
            {support.length > 0 && (
              <div className="folio-support">
                {support.map((f) => (
                  <Print key={f.key} film={f} meta={meta} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <p>Like a film or give it a high rating to place it here.</p>
        )}
      </Reveal>
      <Reveal className="folio-band folio-dna">
        <div>
          <p className="label">04 / Cinematic DNA</p>
          <h2>The cinema within you.</h2>
          {identity ? (
            <>
              <h3>{identity.name}</h3>
              <p>{identity.reason}</p>
              <p className="folio-affinities">
                {['Genres', 'Directors', 'Production countries']
                  .map((group) => ranked(group)[0]?.[0])
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </>
          ) : (
            <p>
              Your portrait is developing. As your collection grows and film details arrive,
              patterns in the stories you return to will emerge here.
            </p>
          )}
          <Link to="/archive/dna">Discover your cinematic DNA →</Link>
        </div>
        {identity && ranked('Genres').length > 0 && (
          <Fingerprint fingerprint={fingerprintValues(data)} />
        )}
      </Reveal>
      <Reveal className="folio-pair">
        <Link to="/archive/exhibitions">
          <Picture format="panel" path={cover} />
          <span className="label">05 / Personal exhibitions</span>
          <h2>Curate your own gallery.</h2>
          <span>{collection ? collection.title : 'Begin an exhibition'} →</span>
        </Link>
        <Link to="/archive/wrapped">
          <Picture format="panel" path={still} />
          <span className="label">06 / Annual Wrapped</span>
          <h2>A year remembered in frames.</h2>
          <span>
            {year
              ? year +
                ' · ' +
                annual.length +
                ' recorded ' +
                (annual.length === 1 ? 'viewing' : 'viewings')
              : 'Explore your diary in years'}{' '}
            →
          </span>
        </Link>
      </Reveal>
      <Reveal className="folio-band paper">
        <p className="label">07 / The public museum</p>
        <h2>Continue exploring.</h2>
        <div className="exploration-links">
          <Link to="/archive/atlas">Personal Atlas →</Link>
          <Link to="/archive/passport">Museum Passport →</Link>
        </div>
        <div className="folio-rooms">
          {rooms.map((room) => {
            const count = room.ids.filter((id) => confirmed.has(id)).length
            return (
              <Link key={room.route} to={room.route}>
                <span>
                  <img alt="" loading="lazy" src={room.src} />
                </span>
                <strong>{room.title}</strong>
                <small>
                  {count
                    ? count + ' of ' + room.ids.length + ' selections matched'
                    : 'Visit collection'}{' '}
                  ↗
                </small>
              </Link>
            )
          })}
        </div>
        <p className="folio-note">
          Only reliably matched watched films count towards these selections. Others may still be in
          your archive.
        </p>
      </Reveal>
    </>
  )
}
