import { profileImage } from '../films/imageSources'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Journey, Progress } from './journey'
import { Picture } from './Picture'

export function Meter({ item }: { item: Progress }) {
  return (
    <span className="exp-meter">
      <span>
        {item.count} / {item.total}
        {item.complete ? ' · Complete' : ''}
      </span>
      <span aria-hidden="true">
        <i style={{ width: (item.count / item.total) * 100 + '%' }} />
      </span>
    </span>
  )
}
function Remaining({ item }: { item: Progress }) {
  if (item.complete) return null
  return (
    <>
      {[false, true].map((pending) => {
        const films = item.remaining.filter((f) => f.pending === pending)
        return films.length ? (
          <details className="exp-remaining" key={String(pending)}>
            <summary>
              {pending ? 'Match pending' : 'Not yet watched'} · {films.length}
            </summary>
            {films.map((f) => (
              <Link key={f.id} to={'/films/' + f.id}>
                {f.title} <small>{f.year}</small>
              </Link>
            ))}
          </details>
        ) : null
      })}
    </>
  )
}
export function RegionalImage({ item }: { item: Journey['places'][number] }) {
  return (
    <span className="exp-region-image">
      <Picture
        format="panel"
        path={item.art}
        slot="(max-width:600px) 86vw, min(30vw,540px)"
        fallback={<i>{item.name}</i>}
      />
    </span>
  )
}
function Seal({ item, number }: { item: Progress; number: number }) {
  return (
    <span className={'exp-seal exp-seal-' + number} aria-hidden="true">
      <svg viewBox="-60 -60 120 120" fill="none" stroke="currentColor" strokeWidth=".8">
        {number === 0 ? (
          <>
            <circle r="55" />
            <circle r="49" />
          </>
        ) : number === 1 ? (
          <>
            <rect x="-48" y="-48" width="96" height="96" rx="25" />
            <rect x="-43" y="-43" width="86" height="86" rx="22" />
          </>
        ) : (
          <>
            <path d="M0 -57 50 -29 50 29 0 57 -50 29 -50 -29Z" />
            <path d="M0 -51 44 -25 44 25 0 51 -44 25 -44 -25Z" />
          </>
        )}
        {Array.from({ length: 36 }, (_, i) => (
          <path key={i} d="M0 -36v5" transform={'rotate(' + i * 10 + ')'} />
        ))}
      </svg>
      <b>
        {item.count}/{item.total}
      </b>
    </span>
  )
}
export function Passport({ book }: { book: Journey }) {
  const [sort, order] = useState('Most explored')
  const artists = [...book.directors].sort(
    (a, b) =>
      (sort === 'Name'
        ? 0
        : (sort === 'Most explored' ? -1 : 1) * (a.count / a.total - b.count / b.total)) ||
      a.name.localeCompare(b.name),
  )
  const sections = [book.shows, book.directors, book.history, book.places]
  return (
    <>
      <header className="exp-pass">
        <div>
          <p className="label">The Personal Archive / Record of visits</p>
          <h1>Your Museum Passport.</h1>
          <p>One record for each film, wherever you found it in the museum.</p>
        </div>
        <div className="exp-total">
          <strong>
            {book.known} / {book.total}
          </strong>
          Unique museum films confirmed watched
        </div>
      </header>
      <div className="exp-body">
        <dl className="exp-stats">
          {sections.map((group, i) => (
            <div key={i}>
              <dt>
                {
                  ['Exhibitions', 'Essential collections', 'Historical eras', 'Regional galleries'][
                    i
                  ]
                }{' '}
                complete
              </dt>
              <dd>
                {group.filter((x) => x.complete).length} / {group.length}
              </dd>
            </div>
          ))}
        </dl>
        <Link to="/archive/wrapped?studio=passport">Create Passport artwork →</Link>
        <p className="exp-caption">
          Confirmed progress includes verified film IDs and enriched high-confidence matches. Each
          section counts its own selections. The overall total counts each TMDB ID once.{' '}
          {book.unresolved > 0 &&
            book.unresolved +
              ' watched films still lack reliable live matches, so progress is a minimum.'}
        </p>
        <section>
          <p className="label">01 / Permanent exhibitions</p>
          <h2>Exhibition stamps.</h2>
          <div className="exp-trio">
            {book.shows.map((show, i) => (
              <article key={show.path}>
                <Link to={show.path} className="exp-stamp">
                  <div>
                    <img loading="lazy" alt="" src={show.src} />
                    <Seal item={show} number={i} />
                  </div>
                  <h3>{show.name}</h3>
                  <Meter item={show} />
                </Link>
                <Remaining item={show} />
              </article>
            ))}
          </div>
        </section>
        <section>
          <p className="label">02 / Essential viewing</p>
          <div className="exp-heading">
            <h2>The Director’s Room.</h2>
            <label>
              Order by{' '}
              <select value={sort} onChange={(e) => order(e.target.value)}>
                {['Most explored', 'Least explored', 'Name'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="exp-caption">
            These marks cover the museum’s essential selections for each filmmaker, a small part of
            their filmography.
          </p>
          <div className="exp-artists">
            {artists.map((artist) => (
              <article key={artist.path}>
                <Link to={artist.path}>
                  <span className="exp-portrait">
                    {artist.name.slice(0, 1)}
                    {artist.profile && (
                      <img
                        loading="lazy"
                        alt=""
                        src={profileImage(artist.profile, 'h632')}
                        onError={(e) => {
                          e.currentTarget.hidden = true
                        }}
                      />
                    )}
                  </span>
                  <span>
                    <strong>{artist.name}</strong>
                    <Meter item={artist} />
                  </span>
                  {artist.complete && (
                    <span className="exp-complete" aria-hidden="true">
                      ✦
                    </span>
                  )}
                </Link>
                <Remaining item={artist} />
              </article>
            ))}
          </div>
        </section>
        <section>
          <p className="label">03 / Landmark films</p>
          <h2>Cinema Through Time.</h2>
          <div className="exp-eras">
            {book.history.map((era) => (
              <article key={era.path}>
                <Link to={era.path}>
                  <small>{era.period}</small>
                  <strong>{era.name}</strong>
                  <Meter item={era} />
                </Link>
                <Remaining item={era} />
              </article>
            ))}
          </div>
        </section>
        <section>
          <p className="label">04 / Regional galleries</p>
          <h2>The Cinematic Atlas.</h2>
          <p>
            These are curated selections.{' '}
            <Link to="/archive/atlas">Explore your films by production country →</Link>
          </p>
          <div className="exp-trio">
            {book.places.map((place) => (
              <article key={place.path}>
                <Link to={place.path}>
                  <RegionalImage item={place} />
                  <h3>{place.name}</h3>
                  <Meter item={place} />
                </Link>
                <Remaining item={place} />
              </article>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
