import { FilmPrint } from './Picture'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { regionPath } from '../atlas/regions'
import { analyse, mean, type Group } from './analysis'
import { preference } from './identity'
import { language } from './language'
import { CountryMap, galleryFor } from './CountryMap'
import { Meter, RegionalImage } from './Passport'
import type { Journey } from './journey'
import type { Metadata } from './store'

type Art = Map<number, Metadata>
type Data = ReturnType<typeof analyse>
const percent = (n: number, d: number) => (d ? ((100 * n) / d).toFixed(1) + '%' : '—')
const average = (g: Group) =>
  g.ratings.length >= 3
    ? '★ ' + mean(g.ratings)?.toFixed(2) + ' · ' + g.ratings.length + ' ratings'
    : 'Fewer than three ratings'
function Prints({ group, meta, limit = 4 }: { group: Group; meta: Art; limit?: number }) {
  return (
    <div className="exp-prints">
      {[...group.records]
        .sort(preference)
        .slice(0, limit)
        .map((f) => (
          <FilmPrint key={f.key} film={f} m={meta.get(f.tmdb ?? 0)} list={limit === 1} />
        ))}
    </div>
  )
}
function Country({ name, group, meta }: { name: string; group?: Group; meta: Art }) {
  const gallery = galleryFor(name)
  const details = useMemo(
    () => (group ? analyse(group.records, [], meta) : undefined),
    [group, meta],
  )
  const languages = details?.ranked('Original language').map(([code]) => language(code))
  const decades = details?.ranked('Release decade').sort(([a], [b]) => a.localeCompare(b))
  const directors = details?.ranked('Directors').slice(0, 4)
  return (
    <div className="exp-country-panel" key={name}>
      <div>
        <p className="label">Country record</p>
        <h2>{name}</h2>
        {group ? (
          <>
            <p>
              {group.count} unique films · {average(group)}
            </p>
            {!!languages?.length && <p>Original languages · {languages.join(', ')}</p>}
            {!!decades?.length && (
              <p>
                Release decades · {decades.map(([d, g]) => d + ' (' + g.count + ')').join(' · ')}
              </p>
            )}
            {!!directors?.length && (
              <p>
                Directing credits ·{' '}
                {directors.map(([n, g]) => n + ' (' + g.count + ')').join(' · ')}
              </p>
            )}
            <Link to="/archive/library" state={{ country: name }}>
              View all films →
            </Link>
          </>
        ) : (
          <p>
            No production credit in the available records. Films awaiting metadata may add a
            connection here.
          </p>
        )}
        {gallery && <Link to={regionPath(gallery)}>Explore this cinema ↗</Link>}
      </div>
      {group && <Prints group={group} meta={meta} />}
    </div>
  )
}
function Ranking({
  groups,
  denominator,
  meta,
  pick,
  languages = false,
}: {
  groups: [string, Group][]
  denominator: number
  meta: Art
  pick: (name: string) => void
  languages?: boolean
}) {
  const [rated, sort] = useState(false)
  const [limit, more] = useState(8)
  const rows = useMemo(
    () =>
      rated
        ? groups
            .filter(([, g]) => g.ratings.length >= 3)
            .sort((a, b) => mean(b[1].ratings)! - mean(a[1].ratings)!)
        : groups,
    [groups, rated],
  )
  return (
    <>
      {!languages && groups.length > 0 && (
        <div className="exp-order">
          {['Film count', 'Average rating'].map((label, i) => (
            <button
              key={label}
              aria-pressed={rated === !!i}
              onClick={() => {
                sort(!!i)
                more(8)
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {!rows.length && (
        <p>
          {rated
            ? 'Three ratings per country are needed to compare averages.'
            : 'Match your films to open this register.'}
        </p>
      )}
      <div className="exp-ranking">
        {rows.slice(0, limit).map(([key, g]) => {
          const share = percent(g.count, denominator)
          return (
            <article key={key}>
              <strong>{g.count}</strong>
              <div>
                {languages ? (
                  <Link to="/archive/library" state={{ language: key }}>
                    {language(key)} →
                  </Link>
                ) : (
                  <button onClick={() => pick(key)}>{key} ↗</button>
                )}
                <small>
                  {share}
                  {!languages && ' · ' + average(g)}
                </small>
                <i aria-hidden="true">
                  <b style={{ width: share }} />
                </i>
              </div>
              <Prints group={g} meta={meta} limit={1} />
            </article>
          )
        })}
      </div>
      {limit < rows.length && (
        <button className="exp-more" onClick={() => more(limit + 12)}>
          Show more · {limit} of {rows.length}
        </button>
      )}
    </>
  )
}
export default function Geography({
  data,
  meta,
  book,
  selected,
  pick,
  running,
}: {
  data: Data
  meta: Art
  book: Journey
  selected: string
  pick: (name: string) => void
  running: boolean
}) {
  const panel = useRef<HTMLDivElement>(null)
  const summary = useMemo(() => {
    const countries = data.ranked('Production countries')
    const languages = data.ranked('Original language')
    const known = data.watched.filter((f) => meta.get(f.tmdb ?? 0)?.countries?.length)
    const international = known.filter(
      (f) => new Set(meta.get(f.tmdb ?? 0)?.countries).size > 1,
    ).length
    const uncommon = countries.filter(([, g]) => g.count <= 3).slice(-4)
    const limited = book.places
      .filter((r) => r.count / r.total < 0.5)
      .sort((a, b) => a.count / a.total - b.count / b.total)
      .slice(0, 3)
    return {
      countries,
      languages,
      known: known.length,
      international,
      uncommon,
      limited,
      places: new Map(countries),
    }
  }, [data, book, meta])
  const { countries, languages, known, international, uncommon, limited, places } = summary
  const [connect, trace] = useState(false)
  const shared = useMemo(() => {
    if (!connect) return []
    return (places.get(selected)?.records ?? []).flatMap((f) => {
      if (!f.liked && (f.rating ?? 0) < 4) return []
      const others = (meta.get(f.tmdb ?? 0)?.countries ?? []).filter((c) => c !== selected)
      return others.length ? [{ film: f, others }] : []
    })
  }, [connect, places, selected, meta])
  const linked = useMemo(() => new Set(shared.flatMap((s) => s.others)), [shared])
  const leading = countries.filter(([, g]) => g.count === countries[0]?.[1].count)
  const show = useCallback(
    (name: string) => {
      pick(name)
      if (!name) return
      requestAnimationFrame(() => {
        panel.current?.focus({ preventScroll: true })
        panel.current?.scrollIntoView({ block: 'nearest' })
      })
    },
    [pick],
  )
  return (
    <>
      <header className="exp-intro">
        <p className="label">The Personal Archive / Cinematic Geography</p>
        <h1>The world through your lens.</h1>
        <p>
          Cinema takes us to places we may never visit, introducing us to lives, languages and
          perspectives beyond our own.
        </p>
        {data.watched.length ? (
          <dl className="exp-stats">
            <div>
              <dt>Production countries</dt>
              <dd>{countries.length || '—'}</dd>
            </div>
            <div>
              <dt>Original languages</dt>
              <dd>{languages.length || '—'}</dd>
            </div>
            <div>
              <dt>International co-productions</dt>
              <dd>{known ? international : '—'}</dd>
            </div>
            <div>
              <dt>Films with country data</dt>
              <dd>
                {known} / {data.watched.length}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="exp-caption">
            Mark films as watched to plot their production countries here.
          </p>
        )}
        {leading.length > 0 && (
          <p className="exp-caption">
            Most explored ·{' '}
            {leading
              .slice(0, 3)
              .map(([n]) => n)
              .join(', ')}
            {leading.length > 3 ? ' and ' + (leading.length - 3) + ' more' : ''} ·{' '}
            {leading[0]![1].count} films{leading.length > 1 ? ' each' : ''}
          </p>
        )}
      </header>
      <CountryMap places={places} selected={selected} pick={show} linked={linked} />
      <div className="exp-body">
        <div
          ref={panel}
          tabIndex={-1}
          className="exp-focus"
          role="region"
          aria-label={selected || 'Country record'}
        >
          {selected ? <Country name={selected} group={places.get(selected)} meta={meta} /> : null}
        </div>
        <details className="exp-directory" onToggle={(e) => trace(e.currentTarget.open)}>
          <summary>Shared production credits in films you liked or rated 4/5 and above</summary>
          <p className="exp-caption">
            Choose a country on the map. Outlines show other production countries credited on the
            same films, independent of where you watched them.
          </p>
          {selected && !shared.length && <p>No shared credits found for {selected}.</p>}
          {shared.map(({ film, others }) => (
            <p key={film.key}>
              {film.title} ·{' '}
              {others.map((c) => (
                <button className="text-link" key={c} onClick={() => show(c)}>
                  {c} ↗{' '}
                </button>
              ))}
            </p>
          ))}
        </details>
        <p className="exp-caption">
          Each watched film counts once in every credited production country. Country totals can
          exceed the number of films. Production credits describe neither filming locations nor the
          nationality of the cast and crew. Missing credits leave gaps in this map. Historical
          labels and small territories may appear only in the directory.
        </p>
        <p className="exp-caption">
          {running ? 'Enrichment in progress. ' : ''}
          <Link to="/archive/library">Manage film matches →</Link> ·{' '}
          <Link to="/archive/passport">Museum Passport →</Link>
        </p>
        <section>
          <p className="label">01 / Country register</p>
          <h2>The places cinema has taken you.</h2>
          {known > 0 && (
            <p>
              Shares use the {known} watched films with country data. Rating comparisons require
              three personal ratings.
            </p>
          )}
          <Ranking groups={countries} denominator={known} meta={meta} pick={show} />
        </section>
        <section className="exp-beyond">
          <p className="label">02 / Further encounters</p>
          <h2>Beyond familiar borders.</h2>
          {uncommon.length > 0 && (
            <>
              <p>Places represented by just one to three films in your collection.</p>
              <div className="exp-rare">
                {uncommon.map(([name, g]) => (
                  <div key={name}>
                    <button onClick={() => show(name)}>
                      {name} · {g.count} ↗
                    </button>
                    <Prints group={g} meta={meta} limit={1} />
                  </div>
                ))}
              </div>
            </>
          )}
          {limited.length > 0 ? (
            <>
              <p>
                These galleries have fewer than half their selections confirmed. A film still
                awaiting a match could already be part of your collection.
              </p>
              <div className="exp-trio">
                {limited.map((place) => (
                  <article key={place.path}>
                    <Link to={place.path}>
                      <RegionalImage item={place} />
                      <h3>{place.name}</h3>
                      <p>{place.subtitle}</p>
                      <Meter item={place} />
                    </Link>
                    {book.unresolved === 0 && data.watched.length > 0 && place.remaining[0] && (
                      <Link className="exp-next" to={'/films/' + place.remaining[0].id}>
                        Outside your watched collection · {place.remaining[0].title} →
                      </Link>
                    )}
                  </article>
                ))}
              </div>
            </>
          ) : (
            <Link to="/atlas">Revisit all regional galleries →</Link>
          )}
        </section>
        <section>
          <p className="label">03 / Original language</p>
          <h2>Languages of cinema.</h2>
          <p>
            Language and production country describe different parts of a film. Shares use only
            films with a known original language.
          </p>
          <Ranking
            languages
            groups={languages}
            denominator={languages.reduce((sum, [, g]) => sum + g.count, 0)}
            meta={meta}
            pick={show}
          />
        </section>
      </div>
    </>
  )
}
