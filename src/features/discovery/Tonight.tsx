import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Label } from '../../shared/ui/Primitives'
import type { Collection } from '../films/Parts'
import { change } from '../personal/store'
import { initial } from './personalize'
import { evening, moodNames, session, type Bill, type Evening } from './evening'
import { Recommendation } from './Recommendation'
import { languages, pathways } from './vocabulary'

const defaults: Evening = {
  mood: 'Surprise me',
  limit: 0,
  double: false,
  balance: 'Balanced',
  languages: [],
  source: 'new',
  rewatches: false,
}
const durations: Record<string, string> = {
  '89': 'Under 90 minutes',
  '119': 'Under two hours',
  '179': 'Under three hours',
  '0': 'No time limit',
  custom: 'Custom duration',
}
export function Tonight({ collection }: { collection: Collection }) {
  const { mode, meta } = collection
  const [options, set] = useState(defaults)
  const [duration, time] = useState('0')
  const [language, languageMode] = useState('any')
  const [bill, show] = useState<Bill>()
  const [busy, work] = useState(false)
  const [message, say] = useState('')
  const [warning, warn] = useState('')
  const sessionRef = useRef<ReturnType<typeof session> | null>(null)
  const request = useRef<AbortController | null>(null)
  const results = useRef<HTMLDivElement>(null)
  const names = { ...languages, ...Object.fromEntries(meta.languages.map((l) => [l.code, l.name])) }
  useEffect(() => () => request.current?.abort(), [])
  function edit(patch: Partial<Evening>) {
    request.current?.abort()
    work(false)
    set({ ...options, ...patch })
    show(undefined)
    say('')
  }
  async function generate(next = options, replace?: number, dismiss = false) {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    const state = (sessionRef.current ??= session())
    const previous = bill?.items ?? []
    const target = replace === undefined ? undefined : previous[replace]
    if (language !== 'any' && !next.languages.length) {
      say('Choose a language or select Any language.')
      return
    }
    if (dismiss && target) {
      const remaining = previous
        .filter((p) => p !== target)
        .map((p, i) => ({ ...p, role: i ? 'An Alternative' : 'The Main Feature', why: p.reason }))
      show({ items: remaining })
    } else if (next.mood !== options.mood) show(undefined)
    work(true)
    say('')
    set(next)
    try {
      if (dismiss && target) {
        const id = target.film.id
        state.dismissed.add(id)
        try {
          await change(
            mode,
            (records) => {
              const row = records.get(initial.key)
              const old = row?.kind === 'curator' ? row : initial
              records.set(initial.key, {
                ...old,
                updated: Date.now(),
                dismissed: [...new Set([...old.dismissed, id])],
                similar: old.similar.filter((n) => n !== id),
              })
            },
            [initial.key],
          )
        } catch {
          if (!signal.aborted) warn('Feedback could only be kept for this visit.')
        }
        if (signal.aborted) return
      }
      const result = await evening(next, mode, meta, state, previous, replace, signal)
      if (signal.aborted) return
      if (result.items.length) show(result)
      else if (previous.length && options.mood === next.mood) say(result.note ?? 'No other match.')
      else show(result)
    } catch {
      if (!signal.aborted) say('The programme could not be prepared. Please retry.')
    } finally {
      if (!signal.aborted) {
        work(false)
        results.current?.focus({ preventScroll: true })
        results.current?.scrollIntoView({ block: 'start' })
      }
    }
  }
  return (
    <section className="dr-tonight paper" id="tonight" aria-labelledby="tonight-title">
      <Label>Evening programme</Label>
      <h2 id="tonight-title">Tonight at the Cinema.</h2>
      <p>
        <em>Every evening deserves a story.</em>
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void generate(
            (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'surprise'
              ? { ...options, mood: 'Surprise me' }
              : options,
          )
        }}
      >
        <div className="dr-filters">
          <label>
            Mood
            <select value={options.mood} onChange={(e) => edit({ mood: e.target.value })}>
              {moodNames.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Programme
            <select
              value={options.double ? 'double' : 'single'}
              onChange={(e) => edit({ double: e.target.value === 'double' })}
            >
              <option value="single">Single feature</option>
              <option value="double">Double feature</option>
            </select>
          </label>
          <label>
            {options.double ? 'Combined time' : 'Available time'}
            <select
              value={duration}
              onChange={(e) => {
                time(e.target.value)
                edit({ limit: e.target.value === 'custom' ? 240 : Number(e.target.value) })
              }}
            >
              {Object.entries(durations).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {duration === 'custom' && (
            <label>
              Maximum minutes
              <input
                required
                type="number"
                min="1"
                step="1"
                value={options.limit || ''}
                onChange={(e) => edit({ limit: Number(e.target.value) })}
              />
            </label>
          )}
        </div>
        <details>
          <summary>More preferences</summary>
          <div className="dr-filters">
            <label>
              Exploration
              <select
                value={options.balance}
                onChange={(e) => edit({ balance: e.target.value as Evening['balance'] })}
              >
                <option>Familiar</option>
                <option>Balanced</option>
                <option>Adventurous</option>
              </select>
            </label>
            <label>
              Source
              <select
                value={options.source}
                onChange={(e) => edit({ source: e.target.value as Evening['source'] })}
              >
                <option value="new">Discover something new</option>
                <option value="saved">From my watchlist</option>
                <option value="museum">From the museum collections</option>
              </select>
            </label>
            <label>
              Viewing history
              <select
                value={options.rewatches ? 'all' : 'new'}
                onChange={(e) => edit({ rewatches: e.target.value === 'all' })}
              >
                <option value="new">Unwatched films only</option>
                <option value="all">Include potential rewatches</option>
              </select>
            </label>
            <label>
              Language
              <select
                value={language}
                onChange={(e) => {
                  languageMode(e.target.value)
                  edit({
                    languages: ['any', 'preferred'].includes(e.target.value)
                      ? []
                      : [e.target.value],
                  })
                }}
              >
                <option value="any">Any language</option>
                <option value="preferred">Preferred languages</option>
                {Object.entries(names).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {language === 'preferred' && (
            <fieldset className="dr-preferences">
              <legend>Choose one or more original languages</legend>
              {Object.entries(languages).map(([code, name]) => (
                <label key={code}>
                  <input
                    type="checkbox"
                    checked={options.languages.includes(code)}
                    onChange={(e) =>
                      edit({
                        languages: e.target.checked
                          ? [...options.languages, code]
                          : options.languages.filter((c) => c !== code),
                      })
                    }
                  />
                  {name}
                </label>
              ))}
            </fieldset>
          )}
        </details>
        <div className="dr-feedback">
          <button disabled={busy} type="submit">
            {bill?.items.length ? 'Another programme' : 'Choose tonight’s film'} →
          </button>
          <button disabled={busy} type="submit" value="surprise">
            Surprise me
          </button>
        </div>
      </form>
      <div tabIndex={-1} ref={results} aria-label="Evening selection" role="region">
        <div role="status">{busy ? 'Preparing tonight’s programme…' : message || bill?.note}</div>
        {warning && <p>{warning}</p>}
        {bill?.pairing && (
          <>
            <p className="dr-pair">{bill.pairing}</p>
            <Link
              className="text-link"
              to={'/studio?pair=' + bill.items.map((i) => i.film.id).join(',')}
            >
              Create a Double Feature Poster ↗
            </Link>
          </>
        )}
        {!!bill?.items.length && (
          <div className="dr-list">
            {bill.items.map((item, i) => {
              const f = item.film
              const invitation = pathways.find(([, theme]) => item.tags.includes(theme))?.[2]
              const synopsis = f.synopsis?.trim().split(/(?<=[.!?])\s/)[0]
              const description = [invitation, synopsis].filter(Boolean).join(' ')
              return (
                <section key={f.id}>
                  <Label>{item.role}</Label>
                  <Recommendation
                    item={{
                      ...item,
                      tags: [
                        f.runtime ? f.runtime + ' min' : 'Runtime unknown',
                        f.language ? (names[f.language] ?? f.language) : 'Language unknown',
                        ...item.tags,
                      ],
                    }}
                    collection={collection}
                    lead={!i || options.double}
                    description={
                      !i && description
                        ? description.length > 260
                          ? description.slice(0, 257).replace(/\s+\S*$/, '') + '…'
                          : description
                        : undefined
                    }
                  >
                    <div className="dr-feedback" role="group" aria-label={'Refine ' + f.title}>
                      <button disabled={busy} onClick={() => void generate(options, i)}>
                        Replace
                      </button>
                      <button disabled={busy} onClick={() => void generate(options, i, true)}>
                        Not interested
                      </button>
                    </div>
                  </Recommendation>
                </section>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
