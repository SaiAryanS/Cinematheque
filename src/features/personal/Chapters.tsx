import { profileImage } from '../films/imageSources'
import { lazy, Suspense, useState, useMemo } from 'react'
import { Link } from 'react-router'
import { Engraving } from './Engraving'
import { months, describe } from './Diary'
import { language } from './language'
import { mean } from './analysis'
import { identity, type Annual } from './annual'
import type { Identity, Metadata } from './store'
import { FilmPrint, Picture } from './Picture'
import registry from '../directors/registry.json'
import './exploration.css'
const CountryMap = lazy(() => import('./CountryMap').then((m) => ({ default: m.CountryMap })))
export const chapters = [
  'The opening frame',
  'A year at the movies',
  'Your viewing rhythm',
  'The stories you sought',
  'Beyond borders',
  'Behind the camera',
  'The films that stayed',
  'Your cinematic identity',
  'The closing frame',
]
type Props = {
  book: Annual
  meta: Map<number, Metadata>
  pick?: Identity
  choose: (key: string) => void
  message: string
  page?: number
}
function Borders({ book }: { book: Annual }) {
  const places = useMemo(() => new Map(book.countries), [book])
  const [selected, pick] = useState('')
  return (
    <div className="explore">
      <Suspense fallback={<p>Opening the map…</p>}>
        <CountryMap places={places} selected={selected} pick={pick} />
      </Suspense>
      {selected && (
        <p>
          {selected} · {places.get(selected)?.films.join(', ') || 'No recorded production credits'}
        </p>
      )}
    </div>
  )
}
function Chapter({ book, meta, pick, choose, message, index, page }: Props & { index: number }) {
  const { data, year, ytd, lookup } = book
  const { watched, entries, ranked, affinities } = data
  const label = (
    <p className="wr-label">
      {year}
      {ytd ? ' · Year to date' : ''} / 0{index + 1} &nbsp; {chapters[index]}
    </p>
  )
  function prints(films: Identity[], limit = 4) {
    if (!films.length) return null
    return (
      <div className="wr-prints">
        {films.slice(0, limit).map((f) => (
          <FilmPrint key={f.key} film={f} m={meta.get(f.tmdb ?? 0)}>
            <span className="archive-caption">
              <strong>{f.title}</strong>
              <small>
                {[
                  f.year ?? meta.get(f.tmdb ?? 0)?.year,
                  index !== 0 && index !== 8 && f.rating ? '★ ' + Number(f.rating.toFixed(2)) : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </span>
          </FilmPrint>
        ))}
      </div>
    )
  }
  if (index === 0 || index === 8) {
    const e = index ? book.latest : book.first
    const film = lookup.get(e.film)!
    const info = meta.get(film.tmdb ?? 0)
    return (
      <div className="wr-frame">
        <Picture
          format="feature"
          panoramic
          eager={page === index || index === 0}
          slot="100vw"
          path={info?.backdrop}
          fallback={info?.poster ? prints([film]) : null}
        />
        <div>
          {label}
          <h2>{index ? 'Until the next frame.' : 'Every story begins somewhere.'}</h2>
          <p>
            {index ? 'Latest' : 'First'} recorded viewing · {describe(e.date)}
          </p>
          <h3>
            {film.title} {film.year ?? info?.year}
            {e.rating ? ' · ★ ' + e.rating : ''}
          </h3>

          {index === 8 && (
            <>
              <p>
                {entries.length} {entries.length === 1 ? 'viewing' : 'viewings'} · {book.days}{' '}
                {book.days === 1 ? 'day' : 'days'} in the diary · {watched.length} unique{' '}
                {watched.length === 1 ? 'film' : 'films'}
              </p>
              <Link to={'?studio=wrapped&year=' + year}>Make a keepsake ↗</Link>
            </>
          )}
          {entries.some((other) => other.key !== e.key && other.date === e.date) && (
            <small>Entries sharing a date have no recorded screening order.</small>
          )}
        </div>
      </div>
    )
  }
  if (index === 1)
    return (
      <>
        {label}
        <h2>
          {watched.length} {watched.length === 1 ? 'film' : 'films'}, {entries.length}{' '}
          {entries.length === 1 ? 'viewing' : 'viewings'}.
        </h2>
        <dl className="wr-numbers">
          {book.stats
            .filter(
              ([k]) =>
                !['Unique films', 'Viewings'].includes(k) &&
                (book.rated || !['Mean rating', 'Rated entries'].includes(k)),
            )
            .map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
        <p>
          {book.rated
            ? book.rated +
              ' distinct ' +
              (book.rated === 1 ? 'film' : 'films') +
              ' rated. The mean includes every rated diary entry.'
            : 'No ratings recorded in this year’s diary.'}{' '}
          {data.knownViewings
            ? 'Runtime includes repeats and covers ' +
              data.knownViewings +
              ' of ' +
              entries.length +
              ' viewings.'
            : 'Viewing runtime is unknown until film lengths are available.'}
        </p>
        {prints(
          watched.filter((f) => meta.get(f.tmdb ?? 0)?.poster),
          8,
        )}
      </>
    )
  if (index === 2) {
    const peak = book.active[0]![1].count
    return (
      <>
        {label}
        <h2>
          {book.days} {book.days === 1 ? 'day' : 'days'} with diary entries.
        </h2>
        <p>
          Entries in {book.active.length} {book.active.length === 1 ? 'month' : 'months'}.{' '}
          {book.rewatches} marked {book.rewatches === 1 ? 'rewatch' : 'rewatches'} (
          {Math.round((100 * book.rewatches) / entries.length)}%).
        </p>
        <ol className="wr-strip">
          {months.map((m, i) => {
            const n = book.active.find(([date]) => Number(date.slice(5)) === i + 1)?.[1].count ?? 0
            return (
              <li key={m}>
                <span>{n}</span>
                <i style={{ height: (80 * n) / peak + '%' }} />
                <abbr title={m}>{m.slice(0, 3)}</abbr>
              </li>
            )
          })}
        </ol>
        <p>
          Most recorded viewings ·{' '}
          {book.active
            .filter(([, g]) => g.count === peak)
            .map(([k]) => months[Number(k.slice(5)) - 1])
            .join(', ')}{' '}
          · {peak}
        </p>
        <small>Gaps describe the diary. Unlogged screenings may be missing.</small>
      </>
    )
  }
  if (index === 3 || index === 5) {
    const directors = index === 5
    const rows = ranked(directors ? 'Directors' : 'Genres')
    const rated = rows
      .filter(([, g]) => g.ratings.length >= 3)
      .sort((a, b) => mean(b[1].ratings)! - mean(a[1].ratings)!)
    const best = rated[0] && mean(rated[0][1].ratings)
    const lead = rows[0]
    const coverage = watched.filter((f) => {
      const m = meta.get(f.tmdb ?? 0)
      return directors ? m?.directors?.length : m?.genres?.length
    }).length
    return (
      <>
        {label}
        <h2>
          {lead
            ? rows[1]?.[1].count === lead[1].count
              ? 'A shared lead.'
              : lead[0]
            : 'Awaiting film credits.'}
        </h2>
        {lead ? (
          <>
            <p>
              {lead[0]} {directors ? 'has a directing credit on' : 'appears among the genres of'}{' '}
              {lead[1].count} of the {coverage} {coverage === 1 ? 'film' : 'films'} with known{' '}
              {directors ? 'directing credits' : 'genres'} ({watched.length} unique{' '}
              {watched.length === 1 ? 'film' : 'films'} in all). Each film counts once per{' '}
              {directors ? 'director' : 'genre'}.
            </p>
            <ol className="wr-ranks">
              {rows.slice(0, 5).map(([name, g]) => {
                const artist =
                  directors && registry.find((a) => (g.id ? a.id === g.id : a.name === name))
                return (
                  <li key={g.id ?? name}>
                    {artist && artist.profile && (
                      <img
                        alt=""
                        loading="lazy"
                        src={profileImage(artist.profile, 'w185')}
                        onError={(e) => {
                          e.currentTarget.hidden = true
                        }}
                      />
                    )}
                    {artist ? (
                      <Link to={'/directors/' + artist.slug}>{name} ↗</Link>
                    ) : (
                      <span>{name}</span>
                    )}
                    <small>
                      {g.count} {g.count === 1 ? 'film' : 'films'}
                      {directors
                        ? ' · ' +
                          g.records.reduce((n, f) => n + (book.visits.get(identity(f)) ?? 0), 0) +
                          ' viewings'
                        : ''}
                    </small>
                    <em>
                      {String(rows.findIndex(([, group]) => group.count === g.count) + 1).padStart(
                        2,
                        '0',
                      )}
                    </em>
                  </li>
                )
              })}
            </ol>
            {best && (
              <p>
                Highest mean ·{' '}
                {rated
                  .filter(([, g]) => mean(g.ratings) === best)
                  .map(([n]) => n)
                  .join(', ')}{' '}
                · {best.toFixed(2)} / 5
              </p>
            )}
            <small>
              Comparisons require three distinct rated films. Each film contributes its mean diary
              rating for this year.
            </small>
            <p className="wr-label">Selected from {lead[0]}</p>
            {prints(lead[1].records)}
          </>
        ) : (
          <p>These credits are still missing from the available film records.</p>
        )}
        {directors && <Link to="/directors">Visit the Director’s Room →</Link>}
      </>
    )
  }
  if (index === 4)
    return (
      <>
        {label}
        <h2>
          {book.countries.length
            ? book.countries.length +
              ' production ' +
              (book.countries.length === 1 ? 'country' : 'countries') +
              ' on record.'
            : 'Beyond borders.'}
        </h2>
        <p>
          Production credits cover {book.covered.length} of {watched.length} films. Each
          co-production counts once per credited country. Filming locations and original languages
          are separate. Language data covers{' '}
          {book.languages.reduce((sum, [, g]) => sum + g.count, 0)} films.
        </p>
        {book.covered.length > 0 && <Borders book={book} />}
        <p>
          Leading production countries ·{' '}
          {book.countries
            .slice(0, 5)
            .map(([n, g]) => n + ' (' + g.count + ')')
            .join(' · ') || 'Awaiting credits'}
        </p>
        <p>
          Original languages {book.languages.length > 0 && '(' + book.languages.length + ')'} ·{' '}
          {book.languages.map(([n, g]) => language(n) + ' (' + g.count + ')').join(' · ') ||
            'Awaiting metadata'}
        </p>
        {book.countries[0] && (
          <>
            <p className="wr-label">Production credit · {book.countries[0][0]}</p>
            {prints(book.countries[0][1].records)}
          </>
        )}
      </>
    )
  if (index === 6)
    return (
      <>
        {label}
        <h2>{chapters[index]}.</h2>
        <label className="wr-select">
          Your film of the year
          <select value={pick?.key ?? ''} onChange={(e) => choose(e.target.value)}>
            <option value="">Leave open</option>
            {[...watched]
              .sort((a, b) => a.title.localeCompare(b.title))
              .map((f) => (
                <option key={f.key} value={f.key}>
                  {f.title} {f.year}
                </option>
              ))}
          </select>
        </label>
        <span role="status">{message}</span>
        {pick && (
          <div className="wr-choice">
            <Picture
              path={meta.get(pick.tmdb ?? 0)?.backdrop}
              format="feature"
              panoramic
              slot="90vw"
              fallback={meta.get(pick.tmdb ?? 0)?.poster ? prints([pick]) : null}
            />
            <h3>{pick.title}</h3>
          </div>
        )}
        {(
          [
            [
              book.highest ? 'Highest diary rating · ' + book.highest + ' / 5' : 'No diary ratings',
              book.top,
            ],
            ['Currently liked · date of like unknown', book.liked],
            ['Marked rewatches or multiple entries', book.revisited],
            ['First recorded this year · no rewatch flag', book.discoveries],
          ] as const
        ).map(([name, films]) => (
          <div key={name}>
            <h3>{name}</h3>
            {films.length ? (
              prints(films)
            ) : name === 'No diary ratings' ? null : (
              <small>
                {name.startsWith('Currently liked')
                  ? 'None of this year’s films are currently liked.'
                  : 'No matching diary records.'}
              </small>
            )}
            {films.length > 4 && (
              <details>
                <summary>All {films.length} titles</summary>
                {films.map((f) => f.title).join(' · ')}
              </details>
            )}
          </div>
        ))}
      </>
    )
  const primary = affinities[0]
  return (
    <>
      {label}
      <div className="wr-identity">
        <div>
          <h2>{primary?.name ?? 'An impression in progress.'}</h2>
          <p>
            {primary?.reason ??
              'This diary has yet to establish a strong pattern. An interpretation needs at least twelve films, ten with genres, 60% genre coverage and enough supporting titles.'}
          </p>
          {primary && (
            <>
              <p>{primary.evidence}</p>
              {prints(primary.examples)}
            </>
          )}
          {affinities.slice(1).map((a) => (
            <details key={a.name}>
              <summary>{a.name}</summary>
              {a.evidence}
            </details>
          ))}
          <small>
            Only this year’s diary films and their annual mean ratings inform this portrait. Current
            likes are excluded.
          </small>
        </div>
        <Engraving data={data} gallery={prints} />
      </div>
      <Link to={'?studio=annual-dna&year=' + year}>Create annual DNA artwork ↗</Link>
    </>
  )
}
export function Chapters(props: Props) {
  return (
    <>
      {chapters.map((title, i) =>
        props.page === undefined || props.page === i ? (
          <section className={'wr-section wr-' + i + (i % 2 ? ' paper' : '')} key={title}>
            <Chapter {...props} index={i} />
          </section>
        ) : null,
      )}
    </>
  )
}
