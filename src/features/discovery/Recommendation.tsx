import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Label } from '../../shared/ui/Primitives'
import { Artwork, Save, type Collection } from '../films/Parts'
import type { Picked } from './engine'

export function Recommendation({
  item,
  collection,
  lead,
  description,
  children,
}: {
  item: Picked
  collection: Collection
  lead: boolean
  description?: string
  children?: ReactNode
}) {
  const { film, directors, tags, why } = item
  const wide = lead && !!film.backdrop
  const path = '/films/' + film.id
  return (
    <article className={lead ? 'dr-lead' : 'dr-work'}>
      <Link to={path} aria-label={'View ' + film.title}>
        <Artwork
          wide={wide}
          eager={lead}
          collection={collection}
          film={wide ? { ...film, poster: film.backdrop } : film}
        />
      </Link>
      <div>
        <Label>{[film.year, ...tags].filter(Boolean).join(' · ')}</Label>
        <h3>
          <Link to={path}>{film.title}</Link>
        </h3>
        {!!directors.length && <p>{directors.join(', ')}</p>}
        {description && <p>{description}</p>}
        <p className="dr-why">
          <strong>Why this film</strong>
          {why}
        </p>
        <Save full film={film} collection={collection} />
        {children}
      </div>
    </article>
  )
}
