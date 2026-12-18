import { memo, useId, useMemo } from 'react'
import { Link } from 'react-router'
import { Picture, Poster } from './Picture'
import { language } from './language'
import { groups, record, type Catalogue, type Item } from './curation'
import type { Collection } from './store'

type Props = { c: Collection; catalogue: Catalogue }
export const number = (n: number) => String(n).padStart(2, '0')
export function Cover({ c, catalogue, entrance = false }: Props & { entrance?: boolean }) {
  const kind = c.coverType ?? 'poster'
  const keys =
    kind === 'montage'
      ? (c.montage ?? c.items.slice(0, 3).map((i) => i.film))
      : [c.cover ?? c.items[0]?.film]
  const images = keys.map((key) => record(catalogue, key).info)
  const wide = kind === 'backdrop' ? images[0]?.backdrop : null
  return (
    <div
      className="cur-cover"
      data-art={kind === 'backdrop' && !wide ? 'poster' : kind}
      data-position={c.position}
      aria-hidden="true"
    >
      <span className="cur-monogram">{c.title.trim().slice(0, 1) || 'C'}</span>
      {kind !== 'type' && (
        <div className="cur-plates">
          {images.map((info, i) => (
            <Picture
              key={i}
              path={wide || info?.poster}
              format={wide ? 'feature' : 'poster'}
              panoramic={entrance && !!wide}
              eager={entrance && i === 0}
              slot={wide ? '(max-width: 800px) 90vw, min(50vw,60rem)' : undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}
const Work = memo(function Work({
  item,
  catalogue,
  n,
  featured,
  layout,
}: {
  item: Item
  catalogue: Catalogue
  n: number
  featured: boolean
  layout: Collection['layout']
}) {
  const { film, info, title, year } = record(catalogue, item.film)
  const wide = featured || layout === 'gallery' ? info?.backdrop : null
  const art = (
    <div className="cur-image" data-wide={!!wide}>
      {wide ? (
        <Picture
          path={wide}
          format="feature"
          panoramic={featured}
          slot={featured ? '90vw' : undefined}
          fallback={<i>{title}</i>}
        />
      ) : film ? (
        <Poster
          film={film}
          m={info}
          slot={layout === 'programme' ? '150px' : featured ? '352px' : undefined}
        />
      ) : (
        <i>{number(n)}</i>
      )}
    </div>
  )
  const name = (
    <>
      {title}
      {year && <small> ({year})</small>}
    </>
  )
  return (
    <article className={'cur-work' + (featured ? ' cur-feature' : '')}>
      {art}
      <div className="cur-caption">
        <p className="cur-label">
          {number(n)}
          {featured ? ' / Centrepiece' : ''}
          {info?.runtime
            ? ' · ' + info.runtime + ' min'
            : layout === 'programme'
              ? ' · Runtime unknown'
              : ''}
        </p>
        <h3>{film?.tmdb ? <Link to={'/films/' + film.tmdb}>{name} ↗</Link> : name}</h3>
        {!!info?.directors?.length && <small>{info.directors.map((d) => d.name).join(', ')}</small>}
        {item.heading && <h4>{item.heading}</h4>}
        {item.note && <p>{item.note}</p>}
        {item.reason && <p>{item.reason}</p>}
        {item.reflection && <blockquote>{item.reflection}</blockquote>}
      </div>
    </article>
  )
})
function Colophon({ items, catalogue }: { items: Item[]; catalogue: Catalogue }) {
  const summary = useMemo(() => {
    const entries = items.map((i) => record(catalogue, i.film))
    const times = entries.flatMap((e) => (e.info?.runtime ? [e.info.runtime] : []))
    const years = entries.flatMap((e) => (e.year ? [e.year] : [])).sort((a, b) => a - b)
    const countries = entries.filter((e) => e.info?.countries?.length)
    const languages = entries.flatMap((e) => (e.info?.language ? [language(e.info.language)] : []))
    return [
      ['Selected films', entries.length],
      ['Recorded watched', entries.filter((e) => e.watched).length],
      [
        'Running time',
        times.length ? times.reduce((a, b) => a + b, 0) + ' min' : 'Unknown',
        times.length,
      ],
      [
        'Release years',
        years.length ? [...new Set([years[0], years.at(-1)])].join(' – ') : 'Unknown',
        years.length,
      ],
      [
        'Production countries',
        [...new Set(countries.flatMap((e) => e.info?.countries ?? []))].join(', ') || 'Unknown',
        countries.length,
      ],
      ['Original languages', [...new Set(languages)].join(', ') || 'Unknown', languages.length],
    ]
  }, [items, catalogue])
  return (
    <details className="cur-info">
      <summary>Exhibition information</summary>
      <dl>
        {summary.map(([label, value, count]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {value}
              {count !== undefined && count !== items.length && (
                <small>
                  {' '}
                  · known for {count} of {items.length}
                </small>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
export function Presentation({ c, catalogue }: Props) {
  const layout = c.layout ?? 'gallery'
  const id = useId()
  const sections = useMemo(() => groups(c), [c.items, c.chapters, c.opener, c.finale])
  let position = 0
  return (
    <article className="cur-show" data-theme={c.theme ?? 'classic'} data-layout={layout}>
      <header className="cur-entrance">
        <Cover entrance c={c} catalogue={catalogue} />
        <div>
          <p className="cur-label">
            Personal exhibition · {number(c.items.length)} {c.items.length === 1 ? 'film' : 'films'}
          </p>
          <h1>{c.title.trim() || 'Untitled exhibition'}</h1>
          {c.subtitle && <h2>{c.subtitle}</h2>}
          {c.curator && <p>Curated by {c.curator}</p>}
        </div>
      </header>
      <div className="cur-pages">
        {(c.description || c.introduction) && (
          <div className="cur-essay">
            {c.description && <h2>{c.description}</h2>}
            {c.introduction && <p>{c.introduction}</p>}
          </div>
        )}
        {!!c.chapters?.length && (
          <nav aria-label="Exhibition chapters">
            {sections.map(
              (s, i) =>
                s.chapter && (
                  <button
                    key={i}
                    onClick={() => {
                      const el = document.getElementById(id + i)
                      el?.focus({ preventScroll: true })
                      el?.scrollIntoView()
                    }}
                  >
                    {s.title} ↓
                  </button>
                ),
            )}
          </nav>
        )}
        {!c.items.length && <p>The first film has yet to be chosen.</p>}
        {sections.map((s, i) => {
          const start = position
          position += s.items.length
          return s.items.length || s.chapter ? (
            <section key={s.chapter?.key ?? s.title} id={id + i} tabIndex={-1}>
              {s.chapter ? (
                <header>
                  <p className="cur-label">
                    Chapter {number((c.chapters?.indexOf(s.chapter) ?? 0) + 1)}
                  </p>
                  <h2>{s.title}</h2>
                  {s.chapter.subtitle && <h4>{s.chapter.subtitle}</h4>}
                  {s.chapter.intro && <p>{s.chapter.intro}</p>}
                </header>
              ) : (
                s.title !== 'Film selection' && (
                  <p className="cur-label">
                    {s.title === 'Unassigned' ? 'Further viewing' : s.title}
                  </p>
                )
              )}
              <div className="cur-works">
                {s.items.map((item, j) => (
                  <Work
                    key={item.film + j}
                    item={item}
                    catalogue={catalogue}
                    n={start + j + 1}
                    layout={layout}
                    featured={item.film === c.featured}
                  />
                ))}
              </div>
            </section>
          ) : null
        })}
        {c.closing && <div className="cur-closing">{c.closing}</div>}
        <Colophon items={c.items} catalogue={catalogue} />
      </div>
    </article>
  )
}
