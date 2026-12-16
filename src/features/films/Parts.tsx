import { Link } from 'react-router'
import { Bookmark, ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import type { Catalogue, Mode, Summary } from '../../types/films'
import type { useWatchlist } from './watchlist'
import { frames } from '../../mocks/frames'
import { exhibitions } from '../museum/content'

export interface Collection {
  meta: Catalogue
  mode: Mode
  list: ReturnType<typeof useWatchlist>
  back: string
}
const studies: Record<string, string | undefined> = {
  spectator: frames[0].src,
  projectionist: frames[1].src,
  auditorium: frames[2].src,
  plaza: exhibitions[0]?.src,
  platform: exhibitions[1]?.src,
  studio: exhibitions[2]?.src,
}
export function Artwork({
  film,
  collection,
  wide = false,
  eager = false,
}: {
  film: Summary
  collection: Collection
  wide?: boolean
  eager?: boolean
}) {
  const [originalFailed, setOriginalFailed] = useState(false)
  const [failed, fail] = useState(false)
  const path = film.poster?.path ?? ''
  const { images } = collection.meta
  const fixture = collection.mode === 'fixture'
  const widths = (wide ? images.backdrops : images.posters).filter(
    (w) => /^w\d+$/.test(w) && Number(w.slice(1)) >= (wide ? 600 : 180),
  )
  const largePosters = widths.filter((w) => Number(w.slice(1)) >= 500)
  const sizes = !wide && eager && largePosters.length ? largePosters : widths
  const slot = wide
    ? 'min(90vw, 108rem)'
    : eager
      ? '(max-width:600px) 33vw, (max-width:900px) 26vw, min(20vw, 24rem)'
      : '(max-width:600px) 42vw, (max-width:900px) 29vw, min(21vw, 27rem)'
  const base =
    images.base === 'https://image.tmdb.org/t/p/' && /^\/[\w-]+\.(jpg|png|webp)$/.test(path)
      ? images.base
      : null
  const src = fixture
    ? Object.hasOwn(studies, path) && studies[path]
    : base && sizes.length
      ? base + sizes[0] + path
      : null
  const original =
    wide && base && !fixture && !originalFailed && images.backdrops.includes('original')
      ? base + 'original' + path
      : null
  const available = src && !failed
  if (wide && !available) return <div className="film-scene missing-scene" aria-hidden="true" />
  return (
    <div
      className={wide ? 'film-scene' : 'film-art'}
      data-study={fixture ? path : undefined}
      data-edition={fixture && !wide ? film.id : undefined}
    >
      {available ? (
        <picture>
          {/* Original has no guaranteed width. Select it separately above the w1280 budget. */}
          {original && (
            <source
              media="(min-width: 1423px), (min-width: 1138px) and (min-resolution: 1.25dppx), (min-width: 949px) and (min-resolution: 1.5dppx), (min-width: 712px) and (min-resolution: 2dppx)"
              srcSet={original}
            />
          )}
          <img
            alt=""
            src={src}
            loading={eager ? 'eager' : 'lazy'}
            width={wide ? 1280 : 500}
            height={wide ? 720 : 750}
            srcSet={
              !fixture && base
                ? sizes.map((s) => base + s + path + ' ' + s.slice(1) + 'w').join(',')
                : undefined
            }
            sizes={slot}
            onError={(event) => {
              if (original && event.currentTarget.currentSrc === original) setOriginalFailed(true)
              else fail(true)
            }}
          />
        </picture>
      ) : (
        <span className="missing">
          ✦<small>Poster unavailable</small>
        </span>
      )}
      {fixture && available && !wide && (
        <span aria-hidden="true" className="study-title">
          {film.title}
        </span>
      )}
    </div>
  )
}
export function Save({
  film,
  collection,
  full = false,
}: {
  film: Summary
  collection: Collection
  full?: boolean
}) {
  const { saved, toggle } = collection.list
  const active = saved.some((s) => s.id === film.id)
  return (
    <button
      type="button"
      className={full ? 'save-full' : 'save'}
      aria-label={(active ? 'Remove from saved films: ' : 'Save film: ') + film.title}
      onClick={() => toggle(film)}
    >
      <Bookmark
        size={19}
        strokeWidth={1.5}
        fill={active ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
      {full && (active ? 'Remove from saved' : 'Save film')}
    </button>
  )
}
export function Gallery({ films, collection }: { films: Summary[]; collection: Collection }) {
  return (
    <ul className="posters">
      {films.map((film) => (
        <li key={film.id}>
          <Link className="record" to={'/films/' + film.id} state={{ back: collection.back }}>
            <Artwork film={film} collection={collection} />
            <span className="record-name">{film.title}</span>
            {film.original && film.original !== film.title && (
              <bdi lang={film.language ?? undefined}>{film.original}</bdi>
            )}
            <span className="label">
              {[
                film.year,
                collection.meta.languages.find((l) => l.code === film.language)?.name ??
                  film.language,
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </span>
          </Link>
          <Save film={film} collection={collection} />
        </li>
      ))}
    </ul>
  )
}

export function RequestState({ error, retry }: { error?: string; retry: () => void }) {
  return error ? (
    <div className="result-state" role="alert">
      <p>{error}</p>
      <button type="button" className="text-link" onClick={retry}>
        Try again
      </button>
    </div>
  ) : (
    <p className="result-state" role="status">
      Opening the archive…
    </p>
  )
}
export function ReturnLink({ back }: { back?: string }) {
  return (
    <Link className="archive-return" to={back ?? '/lobby'}>
      <ArrowLeft size={16} aria-hidden="true" />
      {back ? 'Film Archive' : 'Grand Lobby'}
    </Link>
  )
}
