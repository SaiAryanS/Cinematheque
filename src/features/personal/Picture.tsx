import { memo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { imageBase, imageSet, originalBackdropMedia } from '../films/imageSources'
import type { Identity, Metadata } from './store'

const slots = {
  hero: 'min(90vw, 108rem)',
  poster: '(max-width: 600px) 40vw, (max-width: 960px) 26vw, min(17vw, 20rem)',
  feature: '(max-width: 850px) 90vw, min(50vw, 60rem)',
  panel: '(max-width: 700px) 90vw, min(45vw, 54rem)',
}
const posters = ['w185', 'w342', 'w500', 'w780']
const backdrops = ['w300', 'w780', 'w1280']
type Options = {
  path?: string | null
  format: keyof typeof slots
  fallback?: ReactNode | ((failed: boolean) => ReactNode)
  slot?: string
  panoramic?: boolean
  eager?: boolean
}
export function Picture({
  path,
  format,
  fallback,
  slot,
  panoramic = format === 'hero',
  eager = format === 'hero',
}: Options) {
  const [failed, fail] = useState('')
  const [failedOriginal, markFailedOriginal] = useState('')
  const wide = format !== 'poster'
  const base = path && imageBase(path)
  if (!path || !base || failed === path)
    return <>{typeof fallback === 'function' ? fallback(!!path) : fallback}</>
  const original = base + 'original' + path
  return (
    <picture aria-hidden="true" data-format={format}>
      {wide && panoramic && failedOriginal !== path && (
        <source media={originalBackdropMedia} srcSet={original} />
      )}
      <img
        key={path}
        alt=""
        width={wide ? 1280 : 500}
        height={wide ? 720 : 750}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        sizes={(eager ? '' : 'auto, ') + (slot ?? slots[format])}
        srcSet={imageSet(base, path, wide ? backdrops : posters)}
        src={base + (wide ? 'w780' : 'w342') + path}
        onError={(e) => {
          if (e.currentTarget.currentSrc === original && failedOriginal !== path)
            markFailedOriginal(path)
          else fail(path)
        }}
      />
    </picture>
  )
}
type FilmProps = { film: Identity; m?: Metadata; list?: boolean; slot?: string }
export const Poster = memo(function Poster({ film, m, list, slot }: FilmProps) {
  const info = film.tmdb === m?.id ? m : undefined
  const year = film.year ?? info?.year
  const title = info?.original?.trim() || film.title
  return (
    <span className="shelf-poster">
      <Picture
        format="poster"
        path={info?.poster}
        slot={slot ?? (list ? '76px' : undefined)}
        fallback={(failed) => {
          const state = failed
            ? 'Image failed'
            : !film.tmdb
              ? film.status === 'review'
                ? 'Review match'
                : film.status === 'unmatched'
                  ? 'Unmatched'
                  : 'Awaiting match'
              : info?.enriched
                ? 'No poster'
                : film.failed
                  ? 'Details failed'
                  : 'Awaiting details'
          return (
            <span
              className="archive-placeholder"
              role="img"
              aria-label={['Cinematheque', title, year, state].filter(Boolean).join(' · ')}
              title={[title, year, state].filter(Boolean).join(' · ')}
            >
              <span>Cinematheque</span>
              <i dir="auto">{title}</i>
              <span>{year}</span>
              <span>{state}</span>
            </span>
          )
        }}
      />
    </span>
  )
})
function filmLine(f: Identity, m?: Metadata) {
  return [
    f.year ?? m?.year,
    f.rating ? '★ ' + f.rating : '',
    f.liked ? 'Liked' : '',
    f.saved ? 'Saved' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
export function FilmPrint({
  film,
  m,
  list,
  slot,
  children,
  className,
}: FilmProps & { children?: ReactNode; className?: string }) {
  return (
    <Link
      className={className}
      to={film.tmdb ? '/films/' + film.tmdb : '/archive/library'}
      state={film.tmdb ? undefined : { record: film.key }}
    >
      <Poster film={film} m={m} list={list} slot={slot} />
      {children ?? (
        <span className="archive-caption">
          <strong>{film.title}</strong>
          <small>{filmLine(film, m)}</small>
        </span>
      )}
    </Link>
  )
}
