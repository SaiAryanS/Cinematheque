import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { get } from '../../data/films'
import type { Film } from '../../types/films'
import { Label } from '../../shared/ui/Primitives'
import type { Collection } from '../films/Parts'
import {
  change,
  curatorDefaults,
  fullMetadata,
  mapped,
  metadata,
  useRecords,
} from '../personal/store'
import { pool, presented } from './pool'
import { discoveryDetails, museumIndex } from './engine'
import { expand, interests, initial, profile, programme, type Preferences } from './personalize'
import { languages } from './vocabulary'
import { Recommendation } from './Recommendation'
import type { Picked } from './engine'

// Only request missing public artwork and credits after local selection.
function useDetails(ids: string) {
  const cache = useRef(new Map<number, Film>())
  const [details, store] = useState(new Map<number, Film>())
  useEffect(() => {
    const queue = ids
      .split(',')
      .filter(Boolean)
      .map(Number)
      .filter((id) => !cache.current.has(id))
      .slice(0, 8)
    if (!queue.length) return
    const controller = new AbortController()
    const { signal } = controller
    async function worker() {
      while (queue.length && !signal.aborted) {
        const id = queue.shift()!
        try {
          const film = await get<Film>('films/' + id, signal)
          if (!signal.aborted && film.id === id) {
            const next = cache.current
            if (next.size >= 40) next.delete(next.keys().next().value!)
            next.set(id, film)
            store(new Map(next))
          }
        } catch {
          if (signal.aborted) return
        }
      }
    }
    const timer = setTimeout(() => {
      void worker()
      void worker()
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [ids])
  return details
}

export function Curator({ collection }: { collection: Collection }) {
  const { mode } = collection
  const { rows, error } = useRecords(mode)
  const prefs = rows.find((r) => r.kind === 'curator' && r.key === initial.key)
  const current = prefs?.kind === 'curator' ? prefs : initial
  const settings = current.settings
  const data = useMemo(() => profile(rows, mode), [rows, mode])
  const plan = JSON.stringify(
    data.films && mode === 'live' ? interests(data, current, collection.meta, rows) : [],
  )
  const more = current.similar.filter((id) => !data.lookup.has(id)).at(-1)
  const exclusions = JSON.stringify([
    ...(settings.rewatches ? [] : data.watched),
    ...current.dismissed,
    ...data.pending,
  ])
  const [wide, update] = useState<{
    plan: string
    films: Film[]
    related?: Map<number, number>
    partial: boolean
  }>()
  useEffect(() => {
    if (plan === '[]') return
    const controller = new AbortController()
    const { signal } = controller
    const timer = setTimeout(async () => {
      const skip = new Set<number>(JSON.parse(exclusions))
      try {
        const result = await pool(JSON.parse(plan), mode, signal)
        const ids = result.films
          .map((f) => f.id)
          .filter((id) => !skip.has(id) && !museumIndex.has(id))
          .slice(0, 12)
        const details = await discoveryDetails(more ? [more, ...ids] : ids, signal)
        if (!signal.aborted)
          update({
            plan,
            films: [...details.values()],
            related: result.related,
            partial: result.partial || details.size < ids.length,
          })
      } catch {
        if (!signal.aborted) update({ plan, films: [], partial: true })
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [plan, exclusions, mode, more])
  const groups = useMemo(
    () => programme(wide?.plan === plan ? expand(data, wide.films, wide.related) : data, current),
    [data, current, wide, plan],
  )
  const picks = groups.flatMap(([, items]) => items)
  const visible = picks.map((p) => p.film.id).join(',')
  useEffect(() => {
    if (mode === 'live' && wide?.plan === plan && visible) presented(visible.split(',').map(Number))
  }, [visible, mode, wide, plan])
  const ids = picks
    .filter(
      ({ film, directors }, i) =>
        !wide?.films.some((f) => f.id === film.id) &&
        (!film.poster || !directors.length || (!i && !film.backdrop)),
    )
    .map((item) => item.film.id)
    .join(',')
  const details = useDetails(data.films && (plan === '[]' || wide?.plan === plan) ? ids : '')
  const [message, say] = useState('')
  const [busy, work] = useState(false)
  async function write(update: (old: Preferences) => Preferences, note = '') {
    work(true)
    try {
      await change(
        mode,
        (records) => {
          const old = records.get(initial.key)
          records.set(initial.key, {
            ...update(old?.kind === 'curator' ? old : initial),
            updated: Date.now(),
          })
        },
        [initial.key],
      )
      say(note)
    } catch {
      say('Unable to save curator preferences in this browser.')
    } finally {
      work(false)
    }
  }
  function adjust(patch: Partial<Preferences['settings']>) {
    void write((old) => ({ ...old, settings: { ...old.settings, ...patch } }))
  }
  async function watched(item: Picked) {
    work(true)
    try {
      await change(mode, (records) => {
        const f = mapped(records, item.film)
        records.set(f.key, { ...f, watched: true, manual: true, updated: Date.now() })
        const detail = details.get(item.film.id) ?? wide?.films.find((f) => f.id === item.film.id)
        const m = detail ? fullMetadata(detail) : metadata(item.film)
        const old = records.get(m.key)
        if (!old || (detail && old.kind === 'meta' && !old.enriched)) records.set(m.key, m)
      })
      say(item.film.title + ' marked watched. You can change this in Library.')
    } catch {
      say('Could not update your Library.')
    } finally {
      work(false)
    }
  }
  if (error) return <p role="alert">{error}</p>
  if (!data.films)
    return (
      <p className="dr-note">
        For a programme drawn from your viewing history,{' '}
        <Link to="/archive">start a Personal Archive</Link>.
      </p>
    )
  const availableLanguages = [
    ...new Set(data.candidates.map((c) => c.film.language).filter((l): l is string => !!l)),
  ].sort()
  const periods = [...new Set(data.candidates.map((c) => c.period).filter(Boolean))]
    .sort()
    .reverse()
  return (
    <section className="dr-curator" aria-label="Your Personal Curator">
      <Label>Private programme · On this device</Label>
      <h2>Your Personal Curator</h2>
      <p>
        {data.name ? data.name + ', here' : 'Here'} is a programme drawn from your archive.
        {data.favourites.length > 0
          ? ' Your likes and high ratings point to ' + data.favourites.join(', ') + '.'
          : ' Like a film or rate it four stars or higher to give the curator a starting point.'}
        {data.affinity && (
          <>
            {' '}
            Your Cinematic DNA · <em>{data.affinity}</em>.
          </>
        )}
      </p>
      {(!data.coverage || data.unresolved > 0) && (
        <p className="dr-note">
          Some records lack confirmed matches or film details.{' '}
          <Link to="/archive/library">Review your Library</Link>
        </p>
      )}
      <fieldset className="dr-filters" disabled={busy}>
        <legend>Shape this programme</legend>
        <label>
          Exploration
          <select
            value={settings.balance}
            onChange={(e) =>
              adjust({ balance: e.target.value as Preferences['settings']['balance'] })
            }
          >
            {['Familiar', 'Balanced', 'Adventurous'].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          Original language
          <select value={settings.language} onChange={(e) => adjust({ language: e.target.value })}>
            <option value="">Any language</option>
            {settings.language && !availableLanguages.includes(settings.language) && (
              <option value={settings.language}>
                {languages[settings.language] ?? settings.language}
              </option>
            )}
            {availableLanguages.map((l) => (
              <option key={l} value={l}>
                {languages[l] ?? l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Release period
          <select value={settings.decade} onChange={(e) => adjust({ decade: e.target.value })}>
            <option value="">All decades</option>
            {settings.decade && !periods.includes(settings.decade) && (
              <option>{settings.decade}</option>
            )}
            {periods.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
      </fieldset>
      <div className="dr-preferences">
        {(
          [
            ['rewatches', 'Include rewatches'],
            ['prioritize', 'Prioritize watchlist'],
            ['explore', 'Include underexplored traditions'],
          ] as const
        ).map(([key, text]) => (
          <label key={key}>
            <input
              disabled={busy}
              type="checkbox"
              checked={settings[key]}
              onChange={(e) => adjust({ [key]: e.target.checked })}
            />
            {text}
          </label>
        ))}
        <button disabled={busy} onClick={() => adjust(curatorDefaults)}>
          Reset controls
        </button>
        <button
          disabled={busy || (!current.dismissed.length && !current.similar.length)}
          onClick={() =>
            write(
              (old) => ({ ...old, similar: [], dismissed: [] }),
              'Dismissals and similarity choices cleared. Your Library is unchanged.',
            )
          }
        >
          Reset feedback
        </button>
      </div>
      <p role="status">{message}</p>
      {plan !== '[]' && wide?.plan !== plan && <p role="status">Looking beyond the museum…</p>}
      {wide?.plan === plan && wide.partial && (
        <p className="dr-note">Some catalogue matches are unavailable.</p>
      )}
      {!groups.length && (
        <p>
          No supported recommendations yet. Try widening your filters, saving films or marking your
          favourites.
        </p>
      )}
      {groups.map(([section, items], g) => (
        <section key={section}>
          {g === 0 && <Label>Featured recommendation</Label>}
          <h3>{section}</h3>
          <div className="dr-list">
            {items.map((item, i) => {
              const { id, title } = item.film
              const detail = details.get(id)
              const directors = detail?.crew.filter((c) => c.role === 'Director').map((c) => c.name)
              const pick = detail
                ? {
                    ...item,
                    film: detail,
                    directors: directors?.length ? directors : item.directors,
                  }
                : item
              const similar = current.similar.includes(id)
              return (
                <Recommendation
                  key={id}
                  collection={collection}
                  item={pick}
                  lead={g === 0 && i === 0}
                >
                  <div className="dr-feedback" role="group" aria-label={'Feedback for ' + title}>
                    <button
                      disabled={busy}
                      onClick={() =>
                        write(
                          (old) => ({
                            ...old,
                            dismissed: [...new Set([...old.dismissed, id])],
                            similar: old.similar.filter((k) => k !== id),
                          }),
                          title + ' removed. Reset feedback to restore dismissed films.',
                        )
                      }
                    >
                      Not interested
                    </button>
                    <button
                      disabled={busy}
                      aria-pressed={similar}
                      onClick={() =>
                        write(
                          (old) => ({
                            ...old,
                            similar: old.similar.includes(id)
                              ? old.similar.filter((k) => k !== id)
                              : [...old.similar, id],
                          }),
                          similar
                            ? 'Similarity preference removed.'
                            : 'Looking for more films like ' + title + '.',
                        )
                      }
                    >
                      {similar ? 'Undo more like this' : 'Show me more like this'}
                    </button>
                    {data.watched.has(id) ? (
                      <span>Rewatch</span>
                    ) : (
                      <button disabled={busy} onClick={() => watched(pick)}>
                        Already watched
                      </button>
                    )}
                  </div>
                </Recommendation>
              )
            })}
          </div>
        </section>
      ))}
    </section>
  )
}
