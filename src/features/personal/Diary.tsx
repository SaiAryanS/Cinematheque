import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ChevronLeft, ChevronRight, Ellipsis, RotateCcw } from 'lucide-react'
import type { Mode } from '../../types/films'
import type { Entry, Identity, Metadata } from './store'
import { mean } from './analysis'
import { Poster } from './Picture'
import { DiaryEditor, type Draft } from './DiaryEditor'
import './diary.css'

const pad = (n: number) => String(n).padStart(2, '0')
function localDay() {
  const d = new Date()
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}
export const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleString('en-GB', { month: 'long' }),
)
const stamp = (day: string) => new Date(day + 'T00:00:00Z')
export function describe(day: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'full' }) {
  return stamp(day).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })
}
const monthName = (month: string) => describe(month + '-01', { month: 'long', year: 'numeric' })
function move(month: string, by: number) {
  const d = stamp(month + '-01')
  d.setUTCMonth(d.getUTCMonth() + by)
  return d.toISOString().slice(0, 7)
}
function days(month: string) {
  const first = stamp(month + '-01')
  const offset = (first.getUTCDay() + 6) % 7
  first.setUTCMonth(first.getUTCMonth() + 1, 0)
  return {
    offset,
    dates: Array.from({ length: first.getUTCDate() }, (_, i) => month + '-' + pad(i + 1)),
  }
}
function group(items: Item[], length: number) {
  const map = new Map<string, Item[]>()
  for (const item of items) {
    const k = item.e.date.slice(0, length)
    const list = map.get(k) ?? []
    list.push(item)
    map.set(k, list)
  }
  return map
}
type Item = { e: Entry; f: Identity; m?: Metadata }
const unique = (items: Item[]) => new Set(items.map((i) => i.f.tmdb ?? i.f.key)).size
const defaults = { text: '', rating: '', genre: '', reviewed: false, repeat: false, oldest: false }
type Visit = {
  filters: typeof defaults
  period: string
  calendar: boolean
  day: string
  limit: number
  scroll: number
  advanced: boolean
}
const visits = new Map<string, Visit>()
function Chapter({ month, items }: { month: string; items: Item[] }) {
  const ratings = items.flatMap((i) => (i.e.rating ? [i.e.rating] : []))
  const times = items.flatMap((i) => (i.m?.runtime ? [i.m.runtime] : []))
  const total = times.reduce((a, b) => a + b, 0)
  const strip = [...new Map(items.map((i) => [i.f.tmdb ?? i.f.key, i])).values()]
    .filter((i) => i.m?.poster)
    .slice(0, 4)
  const repeats = items.filter((i) => i.e.rewatch).length
  const decades = new Set(items.flatMap((i) => (i.f.year ? [Math.floor(i.f.year / 10)] : [])))
  return (
    <header className="journal-chapter">
      <div>
        <h2>{monthName(month)}</h2>
        <p>
          Full month · {items.length} viewings · {unique(items)} unique films · {repeats} rewatches
          {ratings.length > 0 && ' · ★ ' + mean(ratings)?.toFixed(2) + ' average'}
          {times.length > 0 &&
            ' · ' +
              Math.floor(total / 60) +
              'h ' +
              (total % 60) +
              'm (' +
              times.length +
              '/' +
              items.length +
              ' runtimes)'}
        </p>
        {repeats > items.length / 2 ? (
          <em>Most entries this month were return visits.</em>
        ) : decades.size >= 3 ? (
          <em>Films from {decades.size} decades shared the screen this month.</em>
        ) : null}
      </div>
      <div className="journal-strip">
        {strip.map((i) => (
          <Poster key={i.e.key} film={i.f} m={i.m} list />
        ))}
      </div>
    </header>
  )
}
function Review({ text }: { text: string }) {
  const [full, show] = useState(false)
  const long = text.length > 280 || text.split('\n').length > 4
  return (
    <div className="journal-review">
      <blockquote className={long && !full ? 'excerpt' : ''}>{text}</blockquote>
      {long && (
        <button aria-expanded={full} onClick={() => show(!full)}>
          {full ? 'Show less' : 'Read full review'}
        </button>
      )}
    </div>
  )
}
function Viewing({
  item,
  edit,
  remember,
}: {
  item: Item
  edit: (v: Draft) => void
  remember: () => void
}) {
  const { e, f, m } = item
  const link = f.tmdb
    ? { to: '/films/' + f.tmdb }
    : { to: '/archive/library', state: { record: f.key } }
  const [menu, show] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  function open(field?: string) {
    show(false)
    toggle.current?.focus({ preventScroll: true })
    edit({ entry: e, date: e.date, field })
  }
  return (
    <article className="journal-entry">
      <Link {...link} aria-label={f.title} onClick={remember}>
        <Poster film={f} m={m} slot="(max-width: 800px) 80px, min(9vw, 136px)" />
      </Link>
      <div>
        <h3>
          <Link {...link} onClick={remember}>
            {f.title}
          </Link>{' '}
          <small>{f.year ?? m?.year}</small>
        </h3>
        <p className="journal-credits">
          {[m?.directors?.map((d) => d.name).join(', '), m?.runtime ? m.runtime + ' min' : '']
            .filter(Boolean)
            .join(' · ')}
        </p>
        <div className="journal-facts">
          {e.rating && (
            <span aria-label={e.rating + ' out of five stars'}>
              {'★'.repeat(Math.floor(e.rating))}
              {e.rating % 1 ? '½' : ''}
            </span>
          )}
          {e.rewatch && (
            <span>
              <RotateCcw size={13} /> Rewatch
            </span>
          )}
          {!f.tmdb && (
            <Link {...link} onClick={remember}>
              Match film →
            </Link>
          )}
        </div>
        {e.review?.trim() ? (
          <Review text={e.review} />
        ) : (
          <button className="journal-write" onClick={() => open('review')}>
            Write a review
          </button>
        )}
      </div>
      <div
        className="journal-menu"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) show(false)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            show(false)
            toggle.current?.focus()
          }
        }}
      >
        <button
          ref={toggle}
          aria-label={'Viewing actions for ' + f.title}
          aria-expanded={menu}
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true })
            show(!menu)
          }}
        >
          <Ellipsis />
        </button>
        {menu && (
          <div>
            {[
              ['Edit viewing', ''],
              ['Edit review', 'review'],
              ['Change rating', 'rating'],
              ['Change viewing date', 'date'],
              ['Update rewatch status', 'rewatch'],
              ['Delete viewing', 'delete'],
            ].map(([label, field]) => (
              <button
                key={label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => open(field)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}
function Activity({
  year,
  entries,
  jump,
}: {
  year: string
  entries: Item[]
  jump: (d: string) => void
}) {
  const byDay = group(entries, 10)
  const totals = [...group(entries, 7)].sort((a, b) => b[1].length - a[1].length)
  const peak = totals[0]
  return (
    <section className="journal-year">
      <p className="label">Contact sheet / {year}</p>
      <h2>Recorded viewing activity.</h2>
      {peak && totals.length > 1 && (
        <p>
          {totals
            .filter((t) => t[1].length === peak[1].length)
            .map((t) => monthName(t[0]))
            .join(', ')}{' '}
          · {peak[1].length} viewings at the monthly peak.
        </p>
      )}
      <div className="journal-activity">
        {months.map((name, i) => {
          const { offset, dates } = days(year + '-' + pad(i + 1))
          return (
            <div key={name}>
              <span>{name.slice(0, 3)}</span>
              <div>
                {dates.map((date, j) => {
                  const count = byDay.get(date)?.length ?? 0
                  const style = j === 0 ? { gridColumnStart: offset + 1 } : undefined
                  if (!count) return <i key={date} style={style} aria-hidden="true" />
                  const label = describe(date) + ' · ' + count + ' recorded'
                  return (
                    <button
                      key={date}
                      style={style}
                      title={label}
                      aria-label={label}
                      data-level={Math.min(count, 3)}
                      onClick={() => jump(date)}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <div className="journal-legend">
        {['No entry', '1 viewing', '2 viewings', '3+ viewings'].map((label, n) => (
          <span key={label}>
            <i data-level={n} />
            {label}
          </span>
        ))}
      </div>
      <p>
        Days without an entry may still have included a film. Select an active day to see all its
        records.
      </p>
    </section>
  )
}
export function Diary({
  films,
  diary,
  meta,
  mode,
}: {
  films: Identity[]
  diary: Entry[]
  meta: Map<number, Metadata>
  mode: Mode
}) {
  const today = localDay()
  const current = today.slice(0, 7)
  const location = useLocation()
  const key = mode + location.key
  const [prior] = useState(() => visits.get(key))
  const [period, choose] = useState(prior?.period ?? '')
  const [day, select] = useState(prior?.day ?? '')
  const [calendar, switchView] = useState(() => {
    try {
      return (
        prior?.calendar ?? localStorage.getItem('cinematheque.diary.view.' + mode) === 'calendar'
      )
    } catch {
      return false
    }
  })
  const [filters, filter] = useState(prior?.filters ?? defaults)
  const [advanced, expand] = useState(prior?.advanced ?? false)
  const [draft, edit] = useState<Draft>()
  const [notice, say] = useState('')
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => say(''), 4200)
    return () => clearTimeout(timer)
  }, [notice])
  const [limit, more] = useState(prior?.limit ?? 36)
  const anchor = useRef<HTMLDivElement>(null)
  const restored = useRef(false)
  const latest = diary[0]?.date.slice(0, 7) ?? current
  const active = period || latest
  const year = active.slice(0, 4)
  const items = useMemo(() => {
    const lookup = new Map(films.map((f) => [f.key, f]))
    return diary.flatMap((e) => {
      const f = lookup.get(e.film)
      return f ? [{ e, f, m: meta.get(f.tmdb ?? 0) }] : []
    })
  }, [films, diary, meta])
  const monthsByDate = useMemo(() => group(items, 7), [items])
  const years = [
    ...new Set([year, current.slice(0, 4), ...[...monthsByDate.keys()].map((k) => k.slice(0, 4))]),
  ]
    .sort()
    .reverse()
  const annual = useMemo(() => items.filter((i) => i.e.date.startsWith(year)), [year, items])
  const genres = useMemo(
    () => [...new Set(items.flatMap((i) => i.m?.genres ?? []))].sort(),
    [items],
  )
  const filtered = useMemo(() => {
    const text = filters.text.trim().toLowerCase()
    const output = annual.filter(
      ({ e, f, m }) =>
        e.date.startsWith(active) &&
        (!text || [f.title, m?.original, m?.title].some((t) => t?.toLowerCase().includes(text))) &&
        (!filters.rating || String(e.rating) === filters.rating) &&
        (!filters.genre || m?.genres?.includes(filters.genre)) &&
        (!filters.repeat || e.rewatch) &&
        (!filters.reviewed || e.review?.trim()),
    )
    return filters.oldest ? output.reverse() : output
  }, [annual, active, filters])
  const byDay = useMemo(() => group(filtered, 10), [filtered])
  const selectedDay = day.startsWith(active + '-')
    ? day
    : (filtered[0]?.e.date ?? (active === current ? today : active + '-01'))
  const display = calendar ? (byDay.get(selectedDay) ?? []) : filtered
  const shown = group(display.slice(0, limit), 7)
  const dated = new Set(items.map((i) => i.f.tmdb ?? i.f.key))
  const undated = new Set(
    films.filter((f) => f.watched && !dated.has(f.tmdb ?? f.key)).map((f) => f.tmdb ?? f.key),
  ).size
  const cellMonth = active.length === 7 ? active : latest
  const cells = days(cellMonth)
  useLayoutEffect(() => {
    if (!restored.current && prior && films.length) {
      restored.current = true
      window.scrollTo({ top: prior.scroll, behavior: 'instant' })
    }
  }, [prior, films.length])
  function remember() {
    if (visits.size >= 16) visits.delete(visits.keys().next().value!)
    visits.set(key, {
      filters,
      period: active,
      day: selectedDay,
      limit,
      calendar,
      advanced,
      scroll: window.scrollY,
    })
  }
  function changeView(value: boolean) {
    switchView(value)
    try {
      localStorage.setItem('cinematheque.diary.view.' + mode, value ? 'calendar' : 'timeline')
    } catch {
      /* Use session state. */
    }
    if (value && active.length === 4)
      choose(filtered[0]?.e.date.slice(0, 7) ?? annual[0]?.e.date.slice(0, 7) ?? year + '-01')
    more(36)
  }
  function navigate(value: string) {
    if (value.length === 4) changeView(false)
    choose(value)
    select('')
    more(36)
  }
  function jump(date: string) {
    filter(defaults)
    choose(date.slice(0, 7))
    select(date)
    switchView(true)
    more(36)
    requestAnimationFrame(() => {
      anchor.current?.focus({ preventScroll: true })
      anchor.current?.scrollIntoView({ block: 'start' })
    })
  }
  function update(patch: Partial<typeof defaults>) {
    filter({ ...filters, ...patch })
    more(36)
    select('')
  }
  const log = (date = today) => edit({ date })
  return (
    <div className="journal paper">
      <header className="journal-intro">
        <div>
          <p className="label">The Personal Archive / 02</p>
          <h1>A life in frames.</h1>
          <p>Revisit your screenings, notes and ratings by date.</p>
        </div>
        <button className="journal-primary" onClick={() => log()}>
          Log a film ＋
        </button>
      </header>
      {items.length > 0 && (
        <div className="journal-totals">
          <span>
            <b>{items.length}</b> recorded viewings
          </span>
          <span>
            <b>{unique(items)}</b> unique films
          </span>
          <span>
            <b>{items.filter((i) => i.e.rewatch).length}</b> rewatches
          </span>
          <span>
            <b>{monthsByDate.size}</b> active months
          </span>
        </div>
      )}
      <div className="journal-tools" ref={anchor} tabIndex={-1}>
        <div className="journal-period">
          <button
            aria-label="Previous month"
            disabled={cellMonth === '0001-01'}
            onClick={() => navigate(active.length === 4 ? year + '-12' : move(active, -1))}
          >
            <ChevronLeft size={18} />
          </button>
          <select
            aria-label="Diary year"
            value={year}
            onChange={(e) => navigate(e.target.value + active.slice(4))}
          >
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <select
            aria-label="Diary month"
            value={active.slice(5)}
            onChange={(e) => navigate(year + (e.target.value ? '-' + e.target.value : ''))}
          >
            <option value="">All months</option>
            {months.map((name, i) => (
              <option key={name} value={pad(i + 1)}>
                {name}
              </option>
            ))}
          </select>
          <button
            aria-label="Next month"
            disabled={cellMonth === '9999-12'}
            onClick={() => navigate(active.length === 4 ? year + '-01' : move(active, 1))}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <button
          onClick={() => {
            navigate(latest)
            filter(defaults)
          }}
        >
          Latest viewing
        </button>
        <button
          onClick={() => {
            navigate(current)
            select(today)
          }}
        >
          This month
        </button>
        <div className="journal-switch">
          {['Timeline', 'Calendar'].map((label, i) => (
            <button key={label} aria-pressed={calendar === !!i} onClick={() => changeView(!!i)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="journal-search">
        <input
          type="search"
          placeholder="Search film titles"
          aria-label="Search diary by title"
          value={filters.text}
          onChange={(e) => update({ text: e.target.value })}
        />
        <select
          aria-label="Chronological order"
          value={filters.oldest ? 'old' : 'new'}
          onChange={(e) => update({ oldest: e.target.value === 'old' })}
        >
          <option value="new">Newest first</option>
          <option value="old">Oldest first</option>
        </select>
        <button aria-expanded={advanced} onClick={() => expand(!advanced)}>
          Filters {advanced ? '−' : '＋'}
        </button>
        <button
          onClick={() => {
            filter(defaults)
            more(36)
            select('')
          }}
        >
          Reset
        </button>
        <span role="status">
          {filtered.length} results · {active.length === 4 ? year : monthName(active)}
        </span>
      </div>
      {advanced && (
        <div className="journal-extra">
          <select
            aria-label="Diary rating"
            value={filters.rating}
            onChange={(e) => update({ rating: e.target.value })}
          >
            <option value="">All ratings</option>
            {Array.from({ length: 10 }, (_, i) => (
              <option key={i} value={(i + 1) / 2}>
                ★ {(i + 1) / 2}
              </option>
            ))}
          </select>
          {!!genres.length && (
            <select
              aria-label="Diary genre"
              value={filters.genre}
              onChange={(e) => update({ genre: e.target.value })}
            >
              <option value="">All genres</option>
              {genres.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          )}
          <label>
            <input
              type="checkbox"
              checked={filters.repeat}
              onChange={(e) => update({ repeat: e.target.checked })}
            />{' '}
            Rewatches only
          </label>
          <label>
            <input
              type="checkbox"
              checked={filters.reviewed}
              onChange={(e) => update({ reviewed: e.target.checked })}
            />{' '}
            Reviewed only
          </label>
        </div>
      )}
      <p role="status" className="journal-notice">
        {notice}
      </p>
      {calendar && (
        <>
          {monthsByDate.has(cellMonth) && (
            <Chapter month={cellMonth} items={monthsByDate.get(cellMonth)!} />
          )}
          <div className="journal-calendar" aria-label={monthName(cellMonth)} role="group">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <span key={d}>{d}</span>
            ))}
            {cells.dates.map((date, i) => {
              const count = byDay.get(date)?.length ?? 0
              return (
                <button
                  key={date}
                  onKeyDown={(event) => {
                    const delta: Record<string, number> = {
                      ArrowLeft: -1,
                      ArrowRight: 1,
                      ArrowUp: -7,
                      ArrowDown: 7,
                    }
                    const step = delta[event.key]
                    if (!step) return
                    event.preventDefault()
                    const buttons = event.currentTarget.parentElement?.querySelectorAll('button')
                    buttons?.[i + step]?.focus()
                  }}
                  style={i === 0 ? { gridColumnStart: cells.offset + 1 } : undefined}
                  aria-label={describe(date) + ' · ' + count + ' results'}
                  aria-pressed={date === selectedDay}
                  data-active={!!count}
                  onClick={() => {
                    select(date)
                    more(36)
                  }}
                >
                  {i + 1}
                  {count > 0 && <b>{count}</b>}
                </button>
              )
            })}
          </div>
          <div className="journal-selected">
            <strong>{describe(selectedDay)}</strong>
            <button onClick={() => log(selectedDay)}>Log on this date ＋</button>
          </div>
        </>
      )}
      {!display.length && (
        <div className="journal-empty">
          <h2>{diary.length ? 'No entries in this selection.' : 'Your first entry awaits.'}</h2>
          <button onClick={() => log(calendar ? selectedDay : today)}>Log a film →</button>
        </div>
      )}
      {[...shown].map(([month, list]) => (
        <section key={month}>
          {!calendar && <Chapter month={month} items={monthsByDate.get(month)!} />}
          {[...group(list, 10)].map(([date, entries]) => (
            <div key={date} className="journal-day">
              <time dateTime={date} aria-label={describe(date)}>
                {date.slice(8)}
                <small>{describe(date, { weekday: 'short', month: 'short' })}</small>
              </time>
              <div>
                {entries.map((item) => (
                  <Viewing key={item.e.key} item={item} edit={edit} remember={remember} />
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
      {limit < display.length && (
        <button className="journal-primary" onClick={() => more(limit + 36)}>
          Load more viewings
        </button>
      )}
      {annual.length > 0 && <Activity year={year} entries={annual} jump={jump} />}
      {!!undated && (
        <aside>
          <h2>Beyond the diary.</h2>
          <p>
            {undated} watched films in your Library have no recorded viewing date. This journal
            includes only dated viewings. Open a personal record to log a date you remember.
          </p>
          <Link to="/archive/library" state={{ undated: true }} onClick={remember}>
            Browse undated films →
          </Link>
        </aside>
      )}
      {draft && (
        <DiaryEditor
          mode={mode}
          films={films}
          meta={meta}
          draft={draft}
          close={() => edit(undefined)}
          done={(msg, date) => {
            edit(undefined)
            say(msg)
            if (date && (!draft.entry || draft.entry.date !== date)) {
              navigate(date.slice(0, 7))
              select(date)
              filter(defaults)
              requestAnimationFrame(() => anchor.current?.scrollIntoView({ block: 'start' }))
            }
          }}
        />
      )}
    </div>
  )
}
