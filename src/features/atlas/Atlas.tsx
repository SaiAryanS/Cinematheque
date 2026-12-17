import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowRight, ArrowLeft } from 'lucide-react'
import { Label } from '../../shared/ui/Primitives'
import { Attribution } from '../../shared/ui/Attribution'
import { entranceSequence } from '../../shared/motion/reveal'
import { useRequest } from '../../data/films'
import type { Catalogue, Status } from '../../types/films'
import { useWatchlist } from '../films/watchlist'
import { numberOf, regions, regionPath, type Place } from './regions'
import land from './land.svg'
import '../films/archive.css'
import './atlas.css'

const Gallery = lazy(() => import('./Gallery'))
const strip = [
  ['Sita Ramam', '2022', '/28EqsZDeEAy4VMZfrYbiyJZznKn.jpg'],
  ['Chungking Express', '1994', '/8e6avmXiqurj5LHkmdHBq6rc5jm.jpg'],
  ['Roma', '2018', '/zl9uqCl5iUSb50sTk2BPzw6bJnU.jpg'],
] as const

function Chart() {
  const enter = useRef<HTMLAnchorElement>(null)
  const [active, select] = useState<Place>(regions[0])
  return (
    <section className="chart paper" id="regions" tabIndex={-1}>
      <div className="atlas-pair">
        <h2>Twelve regions</h2>
        <p>
          Each gallery begins with six films. These selections follow artistic connections across
          borders, including international co-productions. The cities are points of reference for a
          wider region.
        </p>
      </div>
      <div className="atlas-map" role="group" aria-label="Select a region on the map">
        <img src={land} alt="" />
        <svg aria-hidden="true" viewBox="0 0 1080 450">
          {regions.map((r) => (
            <g key={r.slug} stroke="currentColor" fill="currentColor">
              <line
                x1={540 + r.point[0] * 3}
                y1={255 - r.point[1] * 3}
                x2={r.key[0]}
                y2={r.key[1]}
              />
              <circle cx={540 + r.point[0] * 3} cy={255 - r.point[1] * 3} r="3" />
            </g>
          ))}
        </svg>
        {regions.map((r) => (
          <button
            key={r.slug}
            type="button"
            aria-label={r.name}
            aria-pressed={r === active}
            aria-controls="chart-selection"
            onMouseEnter={() => select(r)}
            onFocus={() => select(r)}
            onClick={() => {
              select(r)
              enter.current?.focus()
            }}
            style={{ left: r.key[0] / 10.8 + '%', top: r.key[1] / 4.5 + '%' }}
          >
            {numberOf(r)}
          </button>
        ))}
      </div>
      <div className="chart-selection" id="chart-selection">
        <div aria-live="polite">
          <Label>
            {numberOf(active)} · {active.name} · {active.city}
          </Label>
          <h3>{active.title}</h3>
        </div>
        <Link ref={enter} className="visit" to={regionPath(active.slug)}>
          Enter {active.name}
          <ArrowRight size={18} />
        </Link>
      </div>
      <nav aria-label="Region directory">
        <ol>
          {regions.map((r) => (
            <li key={r.slug}>
              <Link
                to={regionPath(r.slug)}
                onFocus={() => select(r)}
                onMouseEnter={() => select(r)}
              >
                <Label>{numberOf(r)}</Label>
                <div>
                  {r.name}
                  <em>{r.title}</em>
                </div>
                <ArrowRight aria-hidden size={18} />
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </section>
  )
}
function Overview({ live }: { live: boolean }) {
  const intro = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (location.hash === '#regions') {
      const chart = document.getElementById('regions')
      chart?.focus({ preventScroll: true })
      chart?.scrollIntoView()
    } else if (intro.current) return entranceSequence(intro.current)
  }, [])
  return (
    <>
      <title>The Cinematic Atlas — Cinematheque</title>
      <header ref={intro}>
        <div className="atlas-pair" data-reveal-text="">
          <h1>
            One world.<em>A thousand ways of seeing.</em>
          </h1>
          <div>
            <p>
              Follow a train across a field in Bengal. Step into a crowded snack bar in Hong Kong.
              Look up from a courtyard in Mexico City. How does a place teach a filmmaker where to
              put the camera?
            </p>
            <a className="visit" href="#regions">
              Explore the Atlas ↓
            </a>
          </div>
        </div>
        <div className="atlas-strip" data-reveal-image="">
          {strip.map(([title, year, path]) => (
            <figure key={title}>
              {live && (
                <img
                  alt=""
                  src={'https://image.tmdb.org/t/p/w780' + path}
                  srcSet={`https://image.tmdb.org/t/p/w300${path} 300w, https://image.tmdb.org/t/p/w780${path} 780w, https://image.tmdb.org/t/p/w1280${path} 1280w`}
                  sizes="(max-width:680px) 33vw, 35vw"
                  onError={(e) => (e.currentTarget.hidden = true)}
                />
              )}
              <figcaption>
                {title} · {year}
              </figcaption>
            </figure>
          ))}
        </div>
      </header>
      <Chart />
    </>
  )
}
export default function Atlas() {
  const { region } = useParams()
  const place = regions.find((r) => r.slug === region)
  const status = useRequest<Status>('status')
  const catalogue = useRequest<Catalogue>(place ? 'catalogue' : null)
  const mode = status.data?.mode
  const list = useWatchlist(mode)
  const failure = status.error ? status : catalogue
  return (
    <article className="atlas">
      <div className="folio">
        <Label>Collection 04 · The Cinematic Atlas</Label>
        <Link to={region ? '/atlas#regions' : '/lobby'}>
          <ArrowLeft size={16} />
          {region ? 'All regions' : 'Grand Lobby'}
        </Link>
      </div>
      {failure.error ? (
        <p role="alert">
          {failure.error}{' '}
          <button className="text-link" onClick={failure.retry}>
            Try again
          </button>
        </p>
      ) : !mode || (place && !catalogue.data) ? (
        <p role="status">Opening the Atlas…</p>
      ) : mode === 'fixture' ? (
        <p>Fixture mode · Artwork is offline.</p>
      ) : null}
      {list.warning && <p role="alert">{list.warning}</p>}
      {!region ? (
        <Overview live={mode === 'live'} />
      ) : place ? (
        <Suspense fallback={<p role="status">Opening {place.name}…</p>}>
          <Gallery
            place={place}
            collection={
              mode && catalogue.data
                ? { mode, list, meta: catalogue.data, back: '/films' }
                : undefined
            }
          />
        </Suspense>
      ) : (
        <>
          <title>Region not found — Cinematheque</title>
          <h1>Region not found</h1>
          <Link className="visit" to="/atlas">
            Return to the Atlas
          </Link>
        </>
      )}
      {mode === 'live' && <Attribution />}
    </article>
  )
}
