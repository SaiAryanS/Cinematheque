import { observeFrame } from '../../shared/motion/atmosphere'
import { useLayoutEffect, useEffect, useState, useRef } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, Search, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useRequest } from '../../data/films'
import type { Catalogue, Profile, People, Status } from '../../types/films'
import { Label } from '../../shared/ui/Primitives'
import { Attribution } from '../../shared/ui/Attribution'
import { useReducedMotion } from '../../shared/motion/useReducedMotion'
import { Artwork, Gallery, RequestState, Save, type Collection } from '../films/Parts'
import { useWatchlist } from '../films/watchlist'
import { exhibitionForFilm } from '../museum/content'
import { chronological, directors, type Director } from './content'
import '../films/archive.css'
import './directors.css'

const feature = directors[0]!
const number = (i: number) => String(i + 1).padStart(2, '0')
const route = (id: number) => '/directors/' + (directors.find((d) => d.id === id)?.slug ?? id)

function Portrait({ path, large = false }: { path?: string; large?: boolean }) {
  const [failed, fail] = useState(false)
  const reduce = useReducedMotion()
  const base = 'https://image.tmdb.org/t/p/'
  return (
    <motion.div
      className="portrait"
      initial={reduce || large ? false : { y: 14 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: reduce ? 0 : 0.55 }}
    >
      {path && /^\/[\w-]+\.(jpg|webp|png)$/.test(path) && !failed ? (
        <img
          ref={large ? observeFrame : undefined}
          data-aperture={large ? 'portrait' : undefined}
          src={base + 'h632' + path}
          srcSet={
            large ? base + 'h632' + path + ' 1x, ' + base + 'original' + path + ' 2x' : undefined
          }
          alt=""
          loading={large ? 'eager' : 'lazy'}
          onError={() => fail(true)}
        />
      ) : (
        <span className="label">Portrait unavailable</span>
      )}
    </motion.div>
  )
}

function Lookup() {
  const [text, setText] = useState('')
  const [query, search] = useState('')
  const [page, setPage] = useState(1)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const timer = setTimeout(() => search(text.trim()), 350)
    return () => clearTimeout(timer)
  }, [text])
  const waiting = query !== text.trim()
  const request = useRequest<People>(
    query && !waiting ? 'people?query=' + encodeURIComponent(query) + '&page=' + page : null,
  )
  const data = request.data
  return (
    <div className="lookup" role="search">
      <div className="film-filters">
        <div className="title-search">
          <label htmlFor="person">Search by filmmaker</label>
          <span>
            <Search size={19} aria-hidden="true" />
            <input
              ref={input}
              id="person"
              type="search"
              placeholder="Search by name"
              maxLength={100}
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setPage(1)
              }}
            />
            {text && (
              <button
                aria-label="Clear search"
                onClick={() => {
                  setText('')
                  setPage(1)
                  input.current?.focus()
                }}
              >
                <X size={18} />
              </button>
            )}
          </span>
        </div>
      </div>
      {text.trim() &&
        (waiting ? (
          <p role="status">Searching…</p>
        ) : !data ? (
          <RequestState {...request} />
        ) : (
          <>
            <p role="status">
              {data.results.length
                ? 'People matching “' + query + '” · Open a name to check directing credits.'
                : 'No people found. Try another name.'}
            </p>
            <ul>
              {data.results.map((p) => (
                <li key={p.id}>
                  <Link to={route(p.id)}>
                    <bdi>{p.name}</bdi>
                    <small>{p.department}</small>
                    <ArrowRight size={16} />
                  </Link>
                </li>
              ))}
            </ul>
            {data.pages > 1 && (
              <div className="folio">
                <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                  Previous
                </button>
                Page {page} of {data.pages}
                <button disabled={page === data.pages} onClick={() => setPage(page + 1)}>
                  Next
                </button>
              </div>
            )}
          </>
        ))}
    </div>
  )
}

function Entrance({ live }: { live: boolean }) {
  return (
    <>
      <title>The Director’s Room — Cinematheque</title>
      <section className="room-entrance">
        <div>
          <Label>The Director’s Room</Label>
          <h1>
            Every filmmaker sees <em>a different world.</em>
          </h1>
          <p>
            A doorway can promise an escape or keep two people apart. Meet {directors.length}{' '}
            filmmakers through the choices they make about where we stand, what we hear and how long
            we look.
          </p>
          <a className="visit" href="#portraits">
            Explore the gallery <ArrowRight size={16} />
          </a>
        </div>
        <Link className="portrait-link" to={route(feature.id)}>
          <Portrait large path={live ? feature.profile : undefined} />
          <div className="folio">
            <Label>In focus · 01</Label>
            <span>
              {feature.name} <ArrowRight size={18} />
            </span>
          </div>
        </Link>
      </section>
      <section className="paper room-band" id="portraits" tabIndex={-1}>
        <div className="gallery-heading">
          <div>
            <Label>Permanent collection · {directors.length} studies</Label>
            <h2>Portraits</h2>
          </div>
          <Lookup />
        </div>
        <ol className="portrait-list">
          {directors.map((d, i) => (
            <li key={d.id}>
              <Link className="portrait-link" to={route(d.id)}>
                <Portrait path={live ? d.profile : undefined} />
                <div>
                  <Label>Study {number(i)}</Label>
                  <h3>{d.name}</h3>
                  <p>{d.subtitle}</p>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}

function Language({
  director: d,
  profile,
  collection,
}: {
  director: Director
  profile: Profile
  collection: Collection
}) {
  const works = d.essentials.map((ref) => ({
    ref,
    film: profile.films.find((f) => f.id === ref.id),
  }))
  const still = works[4]?.film?.backdrop ? works[4].film : works.find((w) => w.film?.backdrop)?.film
  return (
    <>
      <section className="room-band paper language" data-artist={d.slug}>
        <Label>01 · Curator’s essay</Label>
        <div className="language-copy">
          <h2>
            The cinematic <em>language</em>
          </h2>
          <div>
            {d.essay.split('\n\n').map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
        {still && (
          <figure>
            <Artwork wide film={{ ...still, poster: still.backdrop }} collection={collection} />
            <figcaption className="label">
              {still.title} · {still.year}
            </figcaption>
          </figure>
        )}
        <ol>
          {d.traits.map((trait, i) => (
            <li key={trait}>
              <Label>{number(i)}</Label>
              {trait}
            </li>
          ))}
        </ol>
      </section>
      <section id="essentials" tabIndex={-1} className="room-band midnight">
        <Label>02 · Curator’s selection</Label>
        <h2>Essential viewing</h2>
        <ol className="essentials">
          {works.map(({ film, ref }, i) => {
            const record = film ?? { ...ref, original: null, language: null, poster: null }
            return (
              <li key={ref.id}>
                <Link to={'/films/' + ref.id} aria-label={'View ' + ref.title}>
                  <Artwork film={record} collection={collection} />
                </Link>
                <div>
                  <Label>
                    {number(i)} / 06 · {ref.year}
                    {'series' in ref && ref.series && <span className="series">{ref.series}</span>}
                  </Label>
                  <h3>
                    <Link to={'/films/' + ref.id}>{ref.title}</Link>
                  </h3>
                  <p>{ref.note}</p>
                  <Save film={record} full collection={collection} />
                  {d.landmark?.filmId === ref.id && (
                    <Link className="visit" to={'/timeline#' + d.landmark.era}>
                      {d.landmark.label}
                      <ArrowRight size={16} />
                    </Link>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </section>
      <section id="career" tabIndex={-1} className="career room-band">
        <div>
          <Label>03 · Selected milestones</Label>
          <h2>A life in cinema</h2>
        </div>
        <ol>
          {d.career.map((f) => (
            <li key={f.title}>
              <time className="label">{f.year}</time>
              <div>
                {f.id ? <Link to={'/films/' + f.id}>{f.title}</Link> : <h3>{f.title}</h3>}
                <p>{f.milestone}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}

function Filmography({ profile, collection }: { profile: Profile; collection: Collection }) {
  const [oldest, sort] = useState(false)
  const [limit, show] = useState(12)
  const films = chronological(profile.films, oldest)
  return (
    <section id="filmography" tabIndex={-1} className="paper room-band">
      <Label>
        {collection.mode === 'fixture'
          ? 'Fixture · Selected credits only'
          : 'TMDB · Directing credits'}{' '}
        · {films.length}
      </Label>
      <div className="gallery-heading">
        <h2>Filmography</h2>
        {films.length > 1 && (
          <div className="film-filters">
            <label>
              Sort by year
              <select
                value={oldest ? 'old' : 'new'}
                onChange={(e) => sort(e.target.value === 'old')}
              >
                <option value="new">Newest first</option>
                <option value="old">Oldest first</option>
              </select>
            </label>
          </div>
        )}
      </div>
      {films.length ? (
        <Gallery films={films.slice(0, limit)} collection={collection} />
      ) : (
        <p>No directing credits available for this person.</p>
      )}
      {limit < films.length && (
        <button className="visit" onClick={() => show(limit + 12)}>
          Show more films · {limit} of {films.length}
        </button>
      )}
    </section>
  )
}

function Retrospective({
  profile,
  director: d,
  collection,
}: {
  profile: Profile
  director?: Director
  collection: Collection
}) {
  useLayoutEffect(() => {
    if (window.location.hash !== '#essentials') return
    const target = document.getElementById('essentials')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView()
  }, [profile.id])
  const next = directors[(directors.indexOf(d ?? feature) + 1) % directors.length]!
  const connections = profile.films.flatMap((f) => {
    const room = exhibitionForFilm(f.id)
    return room ? [{ f, room }] : []
  })
  const name = d?.name ?? profile.name
  return (
    <article>
      <title>{name + ' — The Director’s Room'}</title>
      <section className="artist" ref={observeFrame} data-editorial="">
        <Portrait
          large
          path={profile.portrait?.path ?? (collection.mode === 'live' ? d?.profile : undefined)}
        />
        <div>
          <Label>
            {d
              ? 'Portrait ' + number(directors.indexOf(d)) + ' / ' + directors.length
              : (profile.department ?? 'Film credits')}
          </Label>
          <h1>{name}</h1>
          {!!profile.films.length && (
            <Link className="visit" to={'/studio?director=' + profile.id}>
              Create a director tribute ↗
            </Link>
          )}
          {d && <div className="identity">{d.subtitle}</div>}
          {d && <p>{d.intro}</p>}
          <div className="birth">
            {profile.birthday && (
              <span>
                Born <time>{profile.birthday}</time>
              </span>
            )}{' '}
            {profile.birthplace && <span>{profile.birthplace}</span>}
            {profile.deathday && (
              <span>
                Died <time>{profile.deathday}</time>
              </span>
            )}
          </div>
          {d && (
            <nav className="artist-index" aria-label="Retrospective">
              <a href="#essentials">Essential viewing</a>
              <a href="#career">Timeline</a>
              <a href="#filmography">Filmography</a>
            </nav>
          )}
        </div>
      </section>
      {d && <Language director={d} profile={profile} collection={collection} />}
      <Filmography profile={profile} collection={collection} />
      <section className="room-band continue">
        {connections.length > 0 && (
          <>
            <h2>Across the museum</h2>
            {connections.map(({ f, room }) => (
              <Link className="visit" key={f.id} to={'/exhibitions/' + room.slug}>
                {f.title} · {room.title}
                <ArrowRight size={18} />
              </Link>
            ))}
          </>
        )}
        {d && <p>{d.reflection}</p>}
        <div className="folio">
          <Link to="/directors">
            <ArrowLeft size={16} />
            All portraits
          </Link>
          {d && (
            <Link to={route(next.id)}>
              Next · {next.name}
              <ArrowRight size={16} />
            </Link>
          )}
        </div>
      </section>
    </article>
  )
}

function Room({ status }: { status: Status }) {
  const { id } = useParams()
  const d = directors.find((person) => person.slug === id || String(person.id) === id)
  const personId = d?.id ?? (id && /^[1-9]\d{0,9}$/.test(id) ? Number(id) : null)
  const meta = useRequest<Catalogue>(personId ? 'catalogue' : null)
  const profile = useRequest<Profile>(personId ? 'people/' + personId : null)
  const list = useWatchlist(status.mode)
  return (
    <>
      <div className="folio">
        <Link to={id ? '/directors' : '/lobby'}>
          <ArrowLeft size={16} />
          {id ? 'The Director’s Room' : 'Grand Lobby'}
        </Link>
        <Label>Collection 02 · {status.mode === 'live' ? 'Filmmakers' : 'Fixture mode'}</Label>
      </div>
      {list.warning && <p role="alert">{list.warning}</p>}
      {!id ? (
        <Entrance live={status.mode === 'live'} />
      ) : !personId ? (
        <h1>Filmmaker not found</h1>
      ) : !profile.data || !meta.data ? (
        <RequestState {...(meta.error ? meta : profile)} />
      ) : (
        <Retrospective
          profile={profile.data}
          director={d}
          collection={{ meta: meta.data, list, mode: status.mode, back: '/films' }}
        />
      )}
      {status.mode === 'live' && <Attribution />}
    </>
  )
}
export default function Directors() {
  const status = useRequest<Status>('status')
  return (
    <div className="directors">
      {status.data ? <Room status={status.data} /> : <RequestState {...status} />}
    </div>
  )
}
