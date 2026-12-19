import { profileImage } from '../films/imageSources'
import { language } from './language'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { easeOut, timing } from '../../shared/motion/timing'
import { useReducedMotion } from '../../shared/motion/useReducedMotion'
import { eras } from '../timeline/content'
import registry from '../directors/registry.json'
import { exhibitions } from '../museum/content'
import { mean, type analyse, type Group } from './analysis'
import { preference } from './identity'
import type { Identity, Metadata } from './store'
import { FilmPrint, Picture } from './Picture'
import { Engraving } from './Engraving'

type Data = ReturnType<typeof analyse>
type Art = Map<number, Metadata>
type Props = { data: Data; meta: Art }
type Rows = [string, Group][]
const pct = (n: number, d: number) => (d ? ((n / d) * 100).toFixed(1) + '%' : '—')
const avg = (g: Group) =>
  g.ratings.length >= 3
    ? '★ ' + mean(g.ratings)!.toFixed(2) + ' · ' + g.ratings.length + ' ratings'
    : ''
function highest(rows: Rows) {
  return rows
    .filter(([, g]) => g.ratings.length >= 3)
    .sort(
      (a, b) =>
        mean(b[1].ratings)! - mean(a[1].ratings)! || b[1].ratings.length - a[1].ratings.length,
    )
}
function duration(minutes: number, count: number, total: number) {
  return count
    ? Math.floor(minutes / 1440) +
        'd ' +
        Math.floor((minutes % 1440) / 60) +
        'h ' +
        (minutes % 60) +
        'm · ' +
        count +
        '/' +
        total +
        ' known'
    : 'Awaiting runtimes'
}
function Band({
  number,
  label,
  title,
  children,
  dark = false,
}: {
  number: string
  label: string
  title: string
  children: ReactNode
  dark?: boolean
}) {
  const reduce = useReducedMotion()
  return (
    <section className={'dna-band ' + (dark ? 'dna-dark' : 'paper')}>
      <p className="label">
        {number} / {label}
      </p>
      <motion.h2
        initial={false}
        whileInView={reduce ? undefined : { opacity: [0.65, 1], y: [8, 0] }}
        viewport={{ once: true }}
        transition={{ duration: timing.text, ease: easeOut }}
      >
        {title}
      </motion.h2>
      {children}
    </section>
  )
}
function Prints({ films, meta }: { films: Identity[]; meta: Art }) {
  return (
    <div className="dna-prints">
      {films.map((f) => (
        <FilmPrint key={f.key} film={f} m={meta.get(f.tmdb ?? 0)} />
      ))}
    </div>
  )
}
function Samples({ group, meta, n = 4 }: { group: Group; meta: Art; n?: number }) {
  return <Prints films={[...group.records].sort(preference).slice(0, n)} meta={meta} />
}
function IdentityStory({ data, meta }: Props) {
  const [choice, select] = useState('')
  const current = data.affinities.find((v) => v.name === choice) ?? data.affinities[0]
  const example = current?.examples.find((f) => meta.get(f.tmdb ?? 0)?.backdrop)
  const room = current && exhibitions[current.exhibition]
  const credits = new Map<string, number | null | undefined>(
    current?.examples.flatMap((f) =>
      (meta.get(f.tmdb ?? 0)?.directors ?? []).map((d) => [d.name, d.id] as const),
    ),
  )
  return (
    <Band
      number="01"
      label="Your cinematic portrait"
      title={current?.name ?? 'A portrait in progress.'}
    >
      {current ? (
        <>
          <div className="dna-tabs">
            {data.affinities.map((a, i) => (
              <button key={a.name} aria-pressed={current === a} onClick={() => select(a.name)}>
                {i === 0 ? 'Primary · ' : ''}
                {a.name}
              </button>
            ))}
          </div>
          <div className="dna-story">
            <div>
              <p className="dna-lede">{current.reason}</p>
              <p>{current.evidence}</p>
              {credits.size > 0 && (
                <p>
                  Behind these films ·{' '}
                  {[...credits].slice(0, 4).map(([name, id]) =>
                    id ? (
                      <Link key={name} to={'/directors/' + id}>
                        {name}{' '}
                      </Link>
                    ) : (
                      name + ' '
                    ),
                  )}
                </p>
              )}
              {room && <Link to={'/exhibitions/' + room.slug}>Explore {room.title} →</Link>}
            </div>
            {example && (
              <figure>
                <Picture path={meta.get(example.tmdb!)?.backdrop} format="feature" />
                <figcaption>
                  {example.title} {example.year}
                </figcaption>
              </figure>
            )}
          </div>
          <Prints films={current.examples} meta={meta} />
        </>
      ) : (
        <p>
          Keep recording films and matching your collection. An identity appears only when a pattern
          has enough evidence.
        </p>
      )}
      <details>
        <summary>Why this is your cinematic DNA.</summary>
        <p>
          Each watched film counts once. The portrait needs at least 12 films, with genres known for
          at least 10 and 60% of the collection. We compare genre shares, recurring filmmakers,
          languages, production countries and release periods. Each pattern needs at least five
          supporting films and sufficient coverage for its own measure.
        </p>
        <p>
          Each pattern has its own threshold. Relative strength against that threshold leads the
          ranking. Likes can lift a pattern, and at least five ratings can adjust it up or down.
          Unrated films still count. Up to four readings appear here. These are editorial
          interpretations of your films, with no claim about your personality.
        </p>
        {data.affinities.map((a) => (
          <p key={a.name}>
            <b>{a.name}</b> · {a.evidence}
          </p>
        ))}
      </details>
    </Band>
  )
}
function Lifetime({ data, meta }: Props) {
  const { watched, entries, ranked } = data
  const rated = watched.flatMap((f) => (f.rating ? [f.rating] : []))
  const stats = [
    [watched.length, 'Unique watched films'],
    [entries.length, 'Recorded viewings'],
    [entries.filter((e) => e.rewatch).length, 'Rewatches'],
    [rated.length, 'Rated films'],
    [mean(rated)?.toFixed(2) ?? '—', 'Mean rating / 5'],
    [watched.filter((f) => f.liked).length, 'Liked films'],
    [ranked('Production countries').length || '—', 'Production countries'],
    [ranked('Original language').length || '—', 'Original languages'],
    [ranked('Release decade').length || '—', 'Release decades'],
  ] as const
  return (
    <Band number="02" label="Collection register" title="A lifetime in cinema." dark>
      <dl className="dna-numbers">
        {stats.map(([value, title]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="dna-times">
        <p>
          Unique film runtime <b>{duration(data.minutes, data.coverage, watched.length)}</b>
        </p>
        <p>
          Recorded viewing time{' '}
          <b>{duration(data.recordedMinutes, data.knownViewings, entries.length)}</b>
        </p>
      </div>
      <p className="dna-note">
        Coverage among {watched.length} watched films ·{' '}
        {(['genres', 'directors', 'actors', 'countries', 'language'] as const)
          .map((k) => watched.filter((f) => meta.get(f.tmdb ?? 0)?.[k]?.length).length + ' ' + k)
          .join(' · ')}
        . A dash means no evidence yet.
      </p>
    </Band>
  )
}
function Bars({
  rows,
  total,
  meta,
  languageMode = false,
}: {
  rows: Rows
  total: number
  meta: Art
  languageMode?: boolean
}) {
  const [choice, select] = useState('')
  const selected = rows.find(([name]) => name === choice) ?? rows[0]
  if (!selected) return <p>Match films in your Library to reveal these patterns.</p>
  const title = (s: string) => (languageMode ? language(s) : s)
  return (
    <div className="dna-bars">
      <div>
        {rows.map(([name, g]) => (
          <button key={name} aria-pressed={name === selected[0]} onClick={() => select(name)}>
            <span>{title(name)}</span>
            <small>
              {g.count} · {pct(g.count, total)}
            </small>
            <i>
              <b style={{ width: (g.count / total) * 100 + '%' }} />
            </i>
          </button>
        ))}
      </div>
      <div>
        <h3>{title(selected[0])}</h3>
        <p>
          {selected[1].count} films {avg(selected[1])}
        </p>
        <Samples group={selected[1]} meta={meta} n={3} />
      </div>
    </div>
  )
}
function Genres({ data, meta }: Props) {
  const groups = data.ranked('Genres')
  const known = data.watched.filter((f) => meta.get(f.tmdb ?? 0)?.genres?.length).length
  const best = highest(groups).slice(0, 3)
  return (
    <Band number="03" label="Genre affinities" title="The stories you return to.">
      <p>
        Genres known for {known} of {data.watched.length} watched films. Each bar shows the share of
        those known films carrying that genre. A film can appear in several bars.
      </p>
      <Bars rows={groups} total={known} meta={meta} />
      <h3>Highest rated genres</h3>
      {best.length > 0 && <p className="dna-note">Minimum of three ratings per genre.</p>}
      {best.length ? (
        best.map(([name, g]) => (
          <p key={name}>
            {name} · {avg(g)}
          </p>
        ))
      ) : (
        <p>Three ratings in a genre are needed for a comparison.</p>
      )}
    </Band>
  )
}
function Decades({ data, meta }: Props) {
  const periods = data.ranked('Release decade')
  const top = periods[0]
  const [choice, select] = useState('')
  const chosen = periods.find(([label]) => label === choice) ?? top
  const years = data.ranked('Release year').map(([y]) => Number(y))
  const start = Number(chosen?.[0].slice(0, 4))
  const related = eras.filter((e) => e.start <= start + 9 && (e.end ?? Infinity) >= start)
  return (
    <Band number="04" label="Release history" title="Across the decades." dark>
      {top && chosen ? (
        <>
          <p>
            {Math.min(...years)} – {Math.max(...years)} · Most explored{' '}
            {periods
              .filter(([, g]) => g.count === top[1].count)
              .map(([k]) => k)
              .join(', ')}
          </p>
          <div className="dna-histogram">
            {periods
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([label, g]) => (
                <button
                  key={label}
                  aria-pressed={label === chosen[0]}
                  onClick={() => select(label)}
                >
                  <span>{g.count}</span>
                  <i style={{ height: (g.count / top[1].count) * 100 + '%' }} />
                  <b>{label}</b>
                  <small>{g.ratings.length >= 3 ? '★ ' + mean(g.ratings)!.toFixed(1) : '—'}</small>
                </button>
              ))}
          </div>
          <p className="dna-note">
            Release decades · Average stars appear with at least three ratings.
          </p>
          <h3>
            {chosen[0]} · {chosen[1].count} films
          </h3>
          <Samples group={chosen[1]} meta={meta} />
          <div className="dna-links">
            <Link to="/archive/library" state={{ decade: chosen[0] }}>
              Browse the {chosen[0]} →
            </Link>
            {related.map((e) => (
              <Link key={e.id} to={'/timeline#' + e.id}>
                {e.title} ↗
              </Link>
            ))}
          </div>
        </>
      ) : (
        <p>Release years will place your films on this timeline.</p>
      )}
    </Band>
  )
}
function People({
  data,
  meta,
  live,
  confirmed,
}: Props & { live: boolean; confirmed: Set<number | undefined> }) {
  const [rated, order] = useState(false)
  const directors = data.ranked('Directors')
  const list = (rated ? highest(directors) : directors).slice(0, 6)
  const actors = data.ranked('Actors').slice(0, 6)
  const reliable =
    live && data.watched.length > 0 && data.watched.every((f) => f.tmdb && confirmed.has(f.tmdb))
  return (
    <>
      <Band number="05" label="Filmmaker affinity" title="The filmmakers who shaped your cinema.">
        <div className="dna-tabs">
          {['Most watched', 'Highest rated'].map((label, i) => (
            <button key={label} aria-pressed={rated === !!i} onClick={() => order(!!i)}>
              {label}
            </button>
          ))}
        </div>
        <p className="dna-note">
          Each directing credit counts once per film. Averages require at least three ratings.
        </p>
        {!list.length && (
          <p>
            {rated
              ? 'No filmmaker has three rated films yet.'
              : 'Directing credits will appear as your films are matched.'}
          </p>
        )}
        <div className="dna-people">
          {list.map(([name, g]) => {
            const artist = live ? registry.find((r) => r.id === g.id) : undefined
            const path = artist?.slug ?? g.id
            const seen = artist?.films.filter((f) => confirmed.has(f.id)).length
            return (
              <article key={g.id ?? name}>
                <div className="dna-person">
                  {artist?.profile && (
                    <img
                      width={80}
                      height={108}
                      alt=""
                      loading="lazy"
                      src={profileImage(artist.profile, 'h632')}
                      onError={(e) => {
                        e.currentTarget.hidden = true
                      }}
                    />
                  )}
                  <div>
                    <h3>{path ? <Link to={'/directors/' + path}>{name}</Link> : name}</h3>
                    <small>
                      {g.count} films {avg(g)}
                    </small>
                  </div>
                </div>
                <Samples group={g} meta={meta} n={3} />
                {artist && (
                  <p>
                    {seen} / {artist.films.length} essentials matched
                  </p>
                )}
                {artist &&
                  reliable &&
                  artist.films
                    .filter((f) => !confirmed.has(f.id))
                    .slice(0, 2)
                    .map((f) => (
                      <Link className="dna-next" key={f.id} to={'/films/' + f.id}>
                        Still to see · {f.title} →
                      </Link>
                    ))}
              </article>
            )
          })}
        </div>
        <Link to="/directors">Enter The Director’s Room →</Link>
      </Band>
      <Band number="06" label="Available cast credits" title="Familiar faces." dark>
        <p>
          Cast data covers{' '}
          {data.watched.filter((f) => meta.get(f.tmdb ?? 0)?.actors?.length).length} of{' '}
          {data.watched.length} films. The catalogue includes up to ten cast members per film, so
          these counts are partial.
        </p>
        <div className="dna-faces">
          {actors.map(([name, g]) => {
            const portrait = live ? registry.find((r) => r.id === g.id)?.profile : undefined
            return (
              <div key={g.id ?? name}>
                <Samples group={g} meta={meta} n={1} />
                {portrait && (
                  <img
                    src={profileImage(portrait, 'w185')}
                    alt=""
                    width="48"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.hidden = true
                    }}
                  />
                )}
                <strong>{name}</strong>
                <small>{g.count} films</small>
              </div>
            )
          })}
        </div>
      </Band>
    </>
  )
}
function Ratings({ data }: { data: Data }) {
  const rated = data.watched.flatMap((f) => (f.rating ? [f.rating] : []))
  const rows = data.ranked('Ratings')
  const peak = rows[0]?.[1].count
  return (
    <Band number="07" label="Personal ratings" title="The way you rate.">
      {peak ? (
        <>
          <p>
            {rated.length} films · {pct(rated.length, data.watched.length)} of watched films · Mean{' '}
            {mean(rated)?.toFixed(2)} / 5
          </p>
          <div className="dna-histogram">
            {Array.from({ length: 10 }, (_, i) => {
              const label = String((i + 1) / 2)
              const count = rows.find(([k]) => k === label)?.[1].count ?? 0
              return (
                <Link
                  key={label}
                  to="/archive/library"
                  state={{ rating: label }}
                  aria-label={label + ' stars, ' + count + ' films'}
                >
                  <span>{count}</span>
                  <i style={{ height: (count / peak) * 100 + '%' }} />
                  <b>{label} ★</b>
                </Link>
              )
            })}
          </div>
          <p>
            Most often assigned ·{' '}
            {rows
              .filter(([, g]) => g.count === peak)
              .map(([label]) => label + ' ★')
              .join(', ')}{' '}
            ({peak} each)
          </p>
        </>
      ) : (
        <p>Rate a watched film to start this distribution. Unrated films are excluded.</p>
      )}
    </Band>
  )
}
function Rhythms({ data, films }: { data: Data; films: Identity[] }) {
  const years = data.ranked('Viewing year').sort(([a], [b]) => a.localeCompare(b))
  const months = new Map(data.ranked('Viewing month'))
  const peak = data.ranked('Viewing month')[0]
  const labels = Array.from({ length: 12 }, (_, i) =>
    new Date(2000, i, 1).toLocaleString('en-GB', { month: 'short' }),
  )
  const repeats = data.entries.filter((e) => e.rewatch).length
  return (
    <Band number="09" label="Viewing rhythms" title="Time in the theatre.">
      <p>Only dated diary entries appear here. They may cover part of your viewing history.</p>
      {peak && (
        <>
          <p>
            Peak activity ·{' '}
            {[...months]
              .filter(([, g]) => g.count === peak[1].count)
              .map(([date]) => date)
              .join(', ')}{' '}
            with {peak[1].count} entries each. {repeats} marked rewatches (
            {pct(repeats, data.entries.length)}).
          </p>
          <div className="dna-scroll">
            <table>
              <caption>Recorded viewings by year and month</caption>
              <thead>
                <tr>
                  <th>Year</th>
                  {labels.map((l) => (
                    <th key={l}>{l}</th>
                  ))}
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {years.map(([y, g]) => (
                  <tr key={y}>
                    <th scope="row">{y}</th>
                    {labels.map((l, i) => {
                      const count = months.get(y + '-' + String(i + 1).padStart(2, '0'))?.count
                      return (
                        <td key={l} data-month={l}>
                          {count && <i style={{ opacity: 0.1 + (0.8 * count) / peak[1].count }} />}
                          <span>{count ?? '–'}</span>
                        </td>
                      )
                    })}
                    <td data-month="Total">{g.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Recent entries</h3>
          {data.entries
            .slice(-3)
            .reverse()
            .map((e) => (
              <p key={e.key}>
                {e.date} · {films.find((f) => f.key === e.film)?.title}
                {e.rewatch ? ' · Rewatch' : ''}
              </p>
            ))}
        </>
      )}
      <Link to="/archive/diary">Open the Viewing Diary →</Link>
    </Band>
  )
}
export function DNA({
  data,
  meta,
  films,
  live,
  confirmed,
  running,
}: Props & {
  films: Identity[]
  live: boolean
  confirmed: Set<number | undefined>
  running: boolean
}) {
  const identity = data.affinities[0]
  const ready = useMemo(
    () => data.watched.filter((f) => meta.get(f.tmdb ?? 0)?.enriched).length,
    [data, meta],
  )
  const languages = data.ranked('Original language')
  const known = languages.reduce((n, [, g]) => n + g.count, 0)
  return (
    <div className="dna">
      <header className="dna-entrance dna-dark">
        <div>
          <p className="label">Cinematheque / The Personal Archive</p>
          <h1>
            The cinema
            <br />
            <em>within you.</em>
          </h1>
          <p className="dna-lede">
            Every story you encounter leaves something behind. Together, they form a portrait of the
            cinema you carry within you.
          </p>
          <h2>{identity?.name ?? 'Still developing.'}</h2>
          <p>
            {identity?.reason ??
              'Your portrait needs at least twelve watched films and enough recurring patterns to support a reading.'}
          </p>
          {data.watched.length > 0 && (
            <div className="dna-register">
              {data.watched.length} unique films ·{' '}
              {data.ranked('Release decade').length || 'Unknown'} decades
              <br />
              {ready} / {data.watched.length} enriched ·{' '}
              {identity ? 'Pattern supported' : 'Gathering evidence'}{' '}
              {running && ' · Matching in progress'}
            </div>
          )}
          <div>
            <Link to="/discover/constellations?mode=personal">Explore My Cinematic Universe ↗</Link>
          </div>
          <Link to="/archive/library">Manage matching and enrichment →</Link>
        </div>
        <Engraving data={data} gallery={(items) => <Prints films={items} meta={meta} />} />
      </header>
      {!data.watched.length && !data.entries.length ? (
        <section className="dna-band paper">
          <h2>Begin your portrait.</h2>
          <p>
            Mark a film as watched or import your viewing history. As your collection grows, your
            patterns will appear here.
          </p>
          <div className="dna-links">
            <Link to="/films">Explore films →</Link>
            <Link to="/archive/settings">Import from Letterboxd →</Link>
            <Link to="/archive/diary">Viewing Diary →</Link>
            <Link to="/archive/atlas">Personal Atlas →</Link>
            <Link to="/archive/passport">Museum Passport →</Link>
          </div>
        </section>
      ) : (
        <>
          <IdentityStory data={data} meta={meta} />
          <Lifetime data={data} meta={meta} />
          <Genres data={data} meta={meta} />
          <Decades data={data} meta={meta} />
          <People data={data} meta={meta} live={live} confirmed={confirmed} />
          <Ratings data={data} />
          <Band number="08" label="Original languages" title="Cinema across languages." dark>
            <p>
              Original language is known for {known} of {data.watched.length} watched films. It
              describes the film’s language, separately from its production countries.
            </p>
            <Bars rows={languages.slice(0, 10)} total={known} meta={meta} languageMode />
            <div className="exp-dna-links">
              <Link to="/archive/atlas">Explore your Personal Atlas →</Link>
              <Link to="/archive/passport">Your Museum Passport →</Link>
            </div>
          </Band>
          <Rhythms data={data} films={films} />
        </>
      )}
    </div>
  )
}
