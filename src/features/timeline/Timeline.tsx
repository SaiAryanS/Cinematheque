import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react'
import { Label } from '../../shared/ui/Primitives'
import { Attribution } from '../../shared/ui/Attribution'
import { entranceSequence } from '../../shared/motion/reveal'
import { useRequest } from '../../data/films'
import type { Catalogue, Status, Summary, Mode } from '../../types/films'
import { Artwork, Save, type Collection } from '../films/Parts'
import { useWatchlist } from '../films/watchlist'
import { exhibitionForFilm } from '../museum/content'
import selections from '../museum/exhibitions/films.json'
import registry from '../directors/registry.json'
import {
  eras,
  films,
  landmarks,
  movements,
  sources,
  type Era,
  type Landmark,
  type RecordLabel,
} from './content'
import '../films/archive.css'
import './timeline.css'

const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
function idFor(record: RecordLabel, mode?: Mode) {
  return mode === 'fixture' ? (record.fixtureId ?? record.id) : record.id
}
function summary(f: Landmark, mode?: Mode): Summary {
  return {
    id: idFor(f, mode),
    year: f.year,
    title: f.title,
    original: f.original,
    language: f.language,
    poster: mode === 'live' && f.poster ? { path: f.poster } : null,
  }
}

function Opening({ live }: { live: boolean }) {
  const intro = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (intro.current && !location.hash) return entranceSequence(intro.current)
  }, [])
  return (
    <section className="time-opening" ref={intro}>
      <div className="folio">
        <Label>Collection 03 · Cinema Through Time</Label>
        <Link to="/lobby">
          <ArrowLeft size={16} />
          Grand Lobby
        </Link>
      </div>
      <div className="time-lead" data-reveal-text="">
        <h1>
          More than a century of <em>seeing differently.</em>
        </h1>
        <div>
          <p>
            Stand where a spectator stood in 1895. Now change the size of the screen, the sound in
            the room and the distance to the face looking back. Across ten eras, forty films offer
            one route through a changing art.
          </p>
          <Link className="visit" to="#origins">
            Enter the timeline <ArrowDown size={17} />
          </Link>
        </div>
      </div>
      <div className="time-strip" data-reveal-image="">
        {([19, 158023, 157336] as const).map((id) => {
          const f = landmarks[id]
          return (
            <figure key={id}>
              {live && f.backdrop && (
                <img
                  src={'https://image.tmdb.org/t/p/w780' + f.backdrop}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.hidden = true
                  }}
                />
              )}
              <figcaption className="label">
                {f.year} <span>· {f.title}</span>
                {id === 158023 && live && <small className="block">Colourised</small>}
              </figcaption>
            </figure>
          )
        })}
      </div>
    </section>
  )
}

function Rail() {
  const [active, setActive] = useState(0)
  const rail = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const nodes = eras.map((e) => document.getElementById(e.id)!)
    const target = document.getElementById(location.hash.slice(1))
    if (target) {
      if (target instanceof HTMLDetailsElement) target.open = true
      target.focus({ preventScroll: true })
      target.scrollIntoView()
    }
    let frame = 0
    function update() {
      frame = 0
      const top = (rail.current?.offsetHeight ?? 0) + innerHeight * 0.2
      setActive(
        Math.max(
          0,
          nodes.findLastIndex((node) => node.getBoundingClientRect().top <= top),
        ),
      )
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <nav className="time-rail" ref={rail} aria-label="Historical eras">
      {eras.map((era, i) => (
        <Link
          key={era.id}
          to={'#' + era.id}
          aria-label={'Era ' + roman[i] + ' · ' + era.start + ' · ' + era.title}
          aria-current={active === i ? 'location' : undefined}
        >
          <span>{roman[i]}</span>
          <b>{era.start}</b>
        </Link>
      ))}
      <i aria-hidden="true" style={{ width: (active + 1) * 10 + '%' }} />
    </nav>
  )
}

function Reading({ ids }: { ids: number[] }) {
  return (
    <div className="time-sources">
      {ids.map((id) => (
        <a key={id} href={sources[id]!.url} target="_blank" rel="noreferrer">
          {sources[id]!.name} ↗
        </a>
      ))}
    </div>
  )
}

function Movements({ mode }: { mode?: Mode }) {
  return (
    <section className="time-index paper" id="movements" tabIndex={-1}>
      <Label>Further reading</Label>
      <h2>Movements &amp; traditions</h2>
      <p>
        Some filmmakers signed a manifesto. Others shared a city, a moment or an audience. These
        pairings invite comparison across the dates in the timeline.
      </p>
      {Object.entries(movements).map(([key, m]) => (
        <details tabIndex={-1} key={key} id={'study-' + key}>
          <summary>
            <span>{m.title}</span>
            <small className="label">
              {m.kind} · {m.context}
            </small>
          </summary>
          <p>{m.text}</p>
          <ul>
            {m.examples.map((id) => {
              const film = films[id]!
              return (
                <li key={id}>
                  <Link className="text-link" to={'/films/' + idFor(film, mode)}>
                    {film.title} ({film.year})
                  </Link>
                </li>
              )
            })}
          </ul>
          <Reading ids={m.sources} />
        </details>
      ))}
      <Link className="visit" to="#origins">
        Return to 1895 ↑
      </Link>
    </section>
  )
}

function Period({
  era,
  index,
  collection,
  mode,
}: {
  era: Era
  index: number
  collection?: Collection
  mode?: Mode
}) {
  const works = era.works.map(([id, note, companion]) => ({ film: landmarks[id], note, companion }))
  const hero = works[era.hero]!.film
  const prev = eras[index - 1]
  const next = eras[index + 1]
  return (
    <section
      className={'period ' + era.surface}
      tabIndex={-1}
      id={era.id}
      aria-labelledby={era.id + '-name'}
    >
      <header>
        <div>
          <Label>
            Era {roman[index]} · {era.end ? 'Cinema Through Time' : 'Ongoing'}
          </Label>
          <div className="period-date">
            {era.start}–{era.end ?? 'Present'}
          </div>
        </div>
        <div>
          <h2 id={era.id + '-name'}>{era.title}</h2>
          <p>{era.intro}</p>
        </div>
      </header>
      <figure>
        {collection && mode === 'live' && hero.backdrop ? (
          <Artwork
            wide
            film={{ ...summary(hero, mode), poster: { path: hero.backdrop } }}
            collection={collection}
          />
        ) : (
          <div className="film-scene time-empty">
            <Label>{mode === 'fixture' ? 'Offline study' : hero.title}</Label>
          </div>
        )}
        <figcaption className="label">
          {hero.title} · {hero.year}
        </figcaption>
      </figure>
      <div className="time-notes">
        <div>
          <h3>The language of the era</h3>
          <p>{era.language}</p>
          <div className="study-links">
            {era.movements.map((key) => (
              <a
                className="text-link"
                key={key}
                href={'#study-' + key}
                onClick={() => {
                  document.getElementById('study-' + key)?.setAttribute('open', '')
                }}
              >
                {movements[key].title} ↓
              </a>
            ))}
          </div>
        </div>
        <div>
          <h3>Defining developments</h3>
          <dl>
            {era.developments.map(([term, body]) => (
              <div key={term}>
                <dt className="label">{term}</dt>
                <dd>{body}</dd>
              </div>
            ))}
          </dl>
          <details>
            <summary>Historical sources</summary>
            <Reading ids={era.sources} />
          </details>
        </div>
      </div>
      <h3 className="landmark-heading">Landmark films</h3>
      <ol className="landmarks">
        {works.map(({ film, note, companion }) => {
          const record = summary(film, mode)
          const room = exhibitionForFilm(film.id)
          return (
            <li key={film.id}>
              <Link className="landmark-link" to={'/films/' + record.id}>
                {collection ? (
                  <Artwork film={record} collection={collection} />
                ) : (
                  <div className="film-art" />
                )}
                <Label>
                  {film.premiere
                    ? film.premiere + ' premiere · ' + film.year + ' release'
                    : film.year}
                </Label>
                <h4>{film.title}</h4>
              </Link>
              {collection && <Save film={record} collection={collection} />}
              <p>{note}</p>
              <div className="period-links">
                {film.directors.map((person) => {
                  const d = registry.find((p) => p.id === person.id)
                  return mode === 'live' || d ? (
                    <Fragment key={person.id}>
                      <Link to={'/directors/' + (d?.slug ?? person.id)}>
                        {d?.name ?? person.name} ↗
                      </Link>
                      {d?.films.some((entry) => entry.id === film.id) && (
                        <Link to={'/directors/' + d.slug + '#essentials'}>Essential viewing ↗</Link>
                      )}
                    </Fragment>
                  ) : (
                    <span key={person.id}>{person.name}</span>
                  )
                })}
                {companion && (
                  <Link to={'/films/' + idFor(landmarks[companion], mode)}>
                    Savitri · {landmarks[companion].title} ↗
                  </Link>
                )}
                {room && (
                  <Link
                    to={
                      '/exhibitions/' +
                      room.slug +
                      (selections[room.slug].featured.id === film.id ? '#centrepiece' : '')
                    }
                  >
                    {room.title} ↗
                  </Link>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      <nav className="folio" aria-label={'Continue from era ' + roman[index]}>
        {prev ? (
          <Link to={'#' + prev.id}>
            <ArrowLeft size={16} />
            Previous · {prev.start}
          </Link>
        ) : (
          <Link to="#movements">Movements &amp; traditions</Link>
        )}
        <Link to={'#' + (next?.id ?? 'movements')}>
          {next ? 'Next · ' + next.start : 'Movements & traditions'}
          <ArrowRight size={16} />
        </Link>
      </nav>
    </section>
  )
}

function Walk({ mode, meta }: { mode?: Mode; meta?: Catalogue }) {
  const list = useWatchlist(mode)
  const collection = mode && meta ? { mode, meta, list, back: '/films' } : undefined
  return (
    <>
      {list.warning && <p role="alert">{list.warning}</p>}
      <div className="era-walk">
        <Rail />
        {eras.map((era, index) => (
          <Period key={era.id} era={era} index={index} collection={collection} mode={mode} />
        ))}
      </div>
      <Movements mode={mode} />
      {mode === 'live' && <Attribution />}
    </>
  )
}

export default function Timeline() {
  const status = useRequest<Status>('status')
  const meta = useRequest<Catalogue>('catalogue')
  const mode = status.data?.mode
  const error = status.error ? status : meta
  return (
    <article className="timeline">
      <title>Cinema Through Time — Cinematheque</title>
      <Opening live={mode === 'live'} />
      {mode === 'fixture' && <p className="py-4">Fixture mode · Film artwork is offline.</p>}
      {error.error && (
        <div role="alert" className="py-4">
          {error.error}{' '}
          <button className="text-link" onClick={error.retry}>
            Try again
          </button>
        </div>
      )}
      <Walk key={mode} mode={mode} meta={meta.data} />
    </article>
  )
}
