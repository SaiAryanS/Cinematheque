import { observeFrame } from '../../shared/motion/atmosphere'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Label } from '../../shared/ui/Primitives'
import { Artwork, Save, type Collection } from '../films/Parts'
import { exhibitionForFilm } from '../museum/content'
import registry from '../directors/registry.json'
import { eras, movements, type Landmark } from '../timeline/content'
import { numberOf, regionPath, regions, type Place } from './regions'
import { galleries, films } from './content'

function record(film: Landmark, collection?: Collection, wide = false) {
  const path = wide ? film.backdrop : film.poster
  const { id, title, year, original, language } = film
  return {
    id,
    title,
    year,
    original,
    language,
    poster: path && collection?.mode === 'live' ? { path } : null,
  }
}
function Filmmaker({
  person,
  collection,
}: {
  person: { name: string; id: number }
  collection?: Collection
}) {
  const curated = registry.find((d) => d.id === person.id)
  return curated || collection?.mode === 'live' ? (
    <Link to={'/directors/' + (curated?.slug ?? person.id)}>{curated?.name ?? person.name}</Link>
  ) : (
    <span>{person.name}</span>
  )
}
export default function Gallery({ place, collection }: { place: Place; collection?: Collection }) {
  const gallery = galleries[place.slug]
  const count = gallery.works.length
  const hero = films[(gallery.works[gallery.hero] ?? gallery.works[0])[0]]
  const next = regions.find((r) => r.slug === gallery.related)!
  const movement = Object.entries(movements).find(([key]) => key === gallery.era)
  const period = eras.find((e) => e.id === gallery.era)
  const people = registry.filter(
    (d) =>
      gallery.guests?.includes(d.id) ||
      gallery.works.some(([id]) => films[id].directors.some((p) => p.id === d.id)),
  )
  return (
    <>
      <title>{place.name + ' — The Cinematic Atlas'}</title>
      <header className="atlas-pair" ref={observeFrame} data-editorial="">
        <div>
          <Label>
            Region {numberOf(place)} · {place.name}
          </Label>
          <h1>{place.title}</h1>
        </div>
        <div>
          <p>{gallery.geography}</p>
          <a className="visit" href="#selection">
            {count} films ↓
          </a>
        </div>
      </header>
      <figure className="atlas-panorama">
        {collection?.mode === 'live' ? (
          <Artwork wide eager collection={collection} film={record(hero, collection, true)} />
        ) : (
          <div className="film-scene atlas-empty">
            <Label>{collection ? 'Offline study' : hero.title}</Label>
          </div>
        )}
        <figcaption className="folio">
          <Label>
            {hero.title} · {hero.year}
          </Label>
          <span>
            {place.city} · {Math.abs(place.point[1])}° N &nbsp; {Math.abs(place.point[0])}°{' '}
            {place.point[0] < 0 ? 'W' : 'E'}
          </span>
        </figcaption>
      </figure>
      <section className="atlas-essay paper">
        <div>
          <Label>01 · A sense of place</Label>
          <h2>{place.name}</h2>
          {gallery.essay.split('\n\n').map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <div>
          <Label>02 · Cinematic language</Label>
          <h3>{gallery.movement}</h3>
          <p>{gallery.reading}</p>
          {people.length > 0 && (
            <div className="atlas-links">
              {people.map((d) => (
                <Link key={d.id} to={'/directors/' + d.slug}>
                  {d.name} ↗
                </Link>
              ))}
            </div>
          )}
          {movement ? (
            <Link className="visit" to={'/timeline#study-' + movement[0]}>
              {movement[1].title} · Cinema Through Time ↗
            </Link>
          ) : (
            period && (
              <Link className="visit" to={'/timeline#' + period.id}>
                {period.title} · Cinema Through Time ↗
              </Link>
            )
          )}
        </div>
      </section>
      <section id="selection" tabIndex={-1} className="atlas-selection">
        <Label>03 · {count} films from the collection</Label>
        <h2>
          Essential <em>viewing</em>
        </h2>
        <ol>
          {gallery.works.map(([id, note, essay], index) => {
            const film = films[id]
            const featured = place.slug === 'india' ? id === 253533 : index === 3
            const summary = record(film, collection)
            const room = exhibitionForFilm(id)
            const era = eras.find((e) => e.works.some(([key]) => key === id))
            return (
              <li key={id} className={featured ? 'atlas-feature' : undefined}>
                <Link
                  className="atlas-poster"
                  to={'/films/' + id}
                  aria-label={'View ' + film.title}
                >
                  {collection ? (
                    <Artwork film={summary} collection={collection} />
                  ) : (
                    <div className="film-art atlas-empty">
                      <Label>{film.year}</Label>
                    </div>
                  )}
                </Link>
                <div>
                  <Label>
                    {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')} ·{' '}
                    {film.premiere
                      ? film.premiere + ' festival · ' + film.year + ' UK release'
                      : film.year}
                  </Label>
                  <h3>
                    <Link to={'/films/' + id}>{film.title}</Link>
                  </h3>
                  {film.original && film.original !== film.title && (
                    <bdi className="atlas-original" lang={film.language ?? undefined}>
                      {film.original}
                    </bdi>
                  )}
                  <div className="atlas-links">
                    {film.directors.map((person) => (
                      <Filmmaker key={person.id} person={person} collection={collection} />
                    ))}
                  </div>
                  {essay && <h4>{essay.title}</h4>}
                  {note.split('\n\n').map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {essay && (
                    <p>
                      <em>{essay.themes.join(' · ')}</em>
                    </p>
                  )}
                  {collection && <Save film={summary} collection={collection} full />}
                  {(room || era) && (
                    <div className="atlas-links">
                      {era && <Link to={'/timeline#' + era.id}>{era.title} ↗</Link>}
                      {room && <Link to={'/exhibitions/' + room.slug}>{room.title} ↗</Link>}
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </section>
      <section className="atlas-pair">
        <div>
          <Label>Continue exploring · {next.name}</Label>
          <h2>
            <Link to={regionPath(next.slug)}>{next.title} ↗</Link>
          </h2>
        </div>
        <nav aria-label="Continue through the museum">
          <Link className="visit" to="/atlas#regions">
            All regions <ArrowRight size={16} />
          </Link>
          <Link className="visit" to="/directors">
            The Director’s Room ↗
          </Link>
          <Link className="visit" to="/exhibitions">
            Featured exhibitions ↗
          </Link>
          <Link className="visit" to="/films">
            Film Archive · Unfiltered ↗
          </Link>
        </nav>
      </section>
    </>
  )
}
