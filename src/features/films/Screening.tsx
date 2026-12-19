import { FilmEditor } from '../personal/Editor'
import { Link } from 'react-router'
import { exhibitionForFilm } from '../museum/content'
import { ArrowUpRight } from 'lucide-react'
import { useRequest } from '../../data/films'
import type { Film, Credit } from '../../types/films'
import { Artwork, Gallery, Save, RequestState, type Collection } from './Parts'

function CreditName({ person }: { person: Credit }) {
  return person.role === 'Director' && person.id ? (
    <Link className="text-link" to={'/directors/' + person.id}>
      <bdi>{person.name}</bdi>
    </Link>
  ) : (
    <bdi>{person.name}</bdi>
  )
}

function Credits({ heading, people }: { heading: string; people: Credit[] }) {
  if (!people.length) return null
  return (
    <section>
      <h2>{heading}</h2>
      <ul>
        {people.map((person, i) => (
          <li key={i}>
            <CreditName person={person} />
            <span>{person.role}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
export function Screening({ id, collection }: { id: string; collection: Collection }) {
  const valid = /^[1-9]\d{0,9}$/.test(id) && Number(id) <= 2147483647
  const request = useRequest<Film>(valid ? 'films/' + id : null)
  const film = request.data
  if (!valid) return <h1 className="heading">Film not found</h1>
  if (!film) return <RequestState {...request} />
  const directors = film.crew.filter((c) => c.role === 'Director')
  const lang =
    collection.meta.languages.find((l) => l.code === film.language)?.name ?? film.language
  const info = [
    film.year,
    film.runtime ? film.runtime + ' min' : null,
    ...film.genres.map((g) => g.name),
  ].filter(Boolean)
  const exhibition = exhibitionForFilm(film.id)
  const trailer = film.trailers[0]
  return (
    <article>
      <title>{film.title + ' — Cinematheque'}</title>
      {film.backdrop && (
        <Artwork wide eager film={{ ...film, poster: film.backdrop }} collection={collection} />
      )}
      <div className="film-intro">
        <div>
          <Artwork eager film={film} collection={collection} />
        </div>
        <div>
          {info.length > 0 && <p className="label">{info.join('  ·  ')}</p>}
          <h1>{film.title}</h1>
          {film.original && film.original !== film.title && (
            <bdi lang={film.language ?? undefined}>{film.original}</bdi>
          )}
          {directors.length > 0 && (
            <p className="director">
              Directed by{' '}
              {directors.map((d, i) => (
                <span key={i}>
                  {i > 0 ? ', ' : ''}
                  <CreditName person={d} />
                </span>
              ))}
            </p>
          )}
          <FilmEditor detail={film} mode={collection.mode} />
          {film.synopsis && <p className="synopsis">{film.synopsis}</p>}
          <div className="film-actions">
            <Save film={film} collection={collection} full />
            <Link className="visit" to={'/discover?film=' + film.id + '#connections'}>
              Explore connections <ArrowUpRight size={16} />
            </Link>
            <Link className="visit" to={'/colour?film=' + film.id}>
              Explore colours <ArrowUpRight size={16} />
            </Link>
            <Link className="visit" to={'/studio?film=' + film.id}>
              Create artwork <ArrowUpRight size={16} />
            </Link>
            {trailer && (
              <a
                className="visit"
                target="_blank"
                rel="noopener noreferrer"
                href={
                  (trailer.site === 'YouTube'
                    ? 'https://www.youtube.com/watch?v='
                    : 'https://vimeo.com/') + encodeURIComponent(trailer.key)
                }
              >
                Watch trailer on {trailer.site}
                <ArrowUpRight size={16} />
              </a>
            )}
          </div>
          {exhibition && (
            <Link className="visit" to={'/exhibitions/' + exhibition.slug}>
              In exhibition {exhibition.number} · {exhibition.title}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
      <dl className="film-facts">
        {lang && (
          <div>
            <dt>Original language</dt>
            <dd>{lang}</dd>
          </div>
        )}
        {film.countries.length > 0 && (
          <div>
            <dt>Production countries</dt>
            <dd>{film.countries.map((c) => c.name).join(', ')}</dd>
          </div>
        )}
        {film.rating !== null && !!film.votes && collection.mode === 'live' && (
          <div>
            <dt>TMDB audience rating</dt>
            <dd>
              {film.rating.toFixed(1)} / 10 · {film.votes.toLocaleString()} votes
            </dd>
          </div>
        )}
      </dl>
      <div className="film-credits">
        <Credits heading="Cast" people={film.cast} />
        <Credits heading="Selected crew" people={film.crew} />
      </div>
      {film.related.length > 0 && (
        <section>
          <h2>Related films</h2>
          <Gallery films={film.related} collection={collection} />
        </section>
      )}
    </article>
  )
}
