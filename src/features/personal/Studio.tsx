import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import type { Mode } from '../../types/films'
import { change, type Identity, type Collection, type Metadata } from './store'
import {
  covers,
  themes,
  layouts,
  path,
  route,
  record,
  type Catalogue,
  type Update,
} from './curation'
import { start, useQueue } from './queue'
import { completeMetadata } from './match'
import { FilmPicker } from './FilmPicker'
import { Arrangement } from './Arrangement'
import { Presentation, number } from './Presentation'

type Props = { c: Collection; catalogue: Catalogue; update: Update }
function Direction({ c, catalogue, update }: Props) {
  const kind = c.coverType ?? 'poster'
  const montage = c.montage ?? c.items.slice(0, 3).map((i) => i.film)
  return (
    <>
      <fieldset>
        <legend>Colour and paper</legend>
        <div className="cur-swatches">
          {Object.entries(themes).map(([theme, label]) => (
            <button
              key={theme}
              data-theme={theme}
              aria-pressed={theme === (c.theme ?? 'classic')}
              onClick={() => update({ theme: theme as Collection['theme'] })}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <label>
        Presentation
        <select
          value={c.layout ?? 'gallery'}
          onChange={(e) => update({ layout: e.target.value as Collection['layout'] })}
        >
          {Object.entries(layouts).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Cover direction
        <select
          value={kind}
          onChange={(e) => update({ coverType: e.target.value as Collection['coverType'] })}
        >
          {Object.entries(covers).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {kind !== 'type' &&
        (!c.items.length ? (
          <p>Choose films to use their artwork.</p>
        ) : (
          <>
            {kind === 'montage' ? (
              <fieldset>
                <legend>Select up to four posters</legend>
                {c.items.map(({ film }, i) => (
                  <label className="cur-check" key={i}>
                    <input
                      type="checkbox"
                      checked={montage.includes(film)}
                      disabled={montage.length >= 4 && !montage.includes(film)}
                      onChange={(e) =>
                        update({
                          montage: e.target.checked
                            ? [...montage, film]
                            : montage.filter((v) => v !== film),
                        })
                      }
                    />
                    {record(catalogue, film).title}
                  </label>
                ))}
              </fieldset>
            ) : (
              <label>
                Cover film
                <select
                  value={c.cover ?? c.items[0]?.film}
                  onChange={(e) => update({ cover: e.target.value })}
                >
                  {c.items.map(({ film }, i) => (
                    <option key={i} value={film}>
                      {record(catalogue, film).title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Image position
              <select
                value={c.position ?? 'center'}
                onChange={(e) => update({ position: e.target.value as Collection['position'] })}
              >
                <option value="top">Top</option>
                <option value="center">Centre</option>
                <option value="bottom">Bottom</option>
              </select>
            </label>
            <p>
              Unavailable artwork falls back to another available image or the exhibition initial.
            </p>
          </>
        ))}
    </>
  )
}
const fields = ['title', 'subtitle', 'description', 'introduction', 'curator', 'closing'] as const
const steps = [
  'Exhibition identity',
  'Visual direction',
  'Film selection',
  'Chapters and arrangement',
  'Preview',
]
function incomplete(c: Collection) {
  if (!c.title.trim()) return 'Enter an exhibition title.'
  if (!c.items.length) return 'Select at least one film before marking ready.'
  if (c.chapters?.some((ch) => !ch.title.trim()))
    return 'Give each chapter a title before marking ready.'
  return ''
}
export function Studio({
  initial,
  base,
  mode,
}: {
  initial: Collection
  base: Catalogue
  mode: Mode
}) {
  const [c, set] = useState(initial),
    [step, go] = useState(0),
    [status, say] = useState('Saved locally'),
    [busy, wait] = useState(false)
  const navigate = useNavigate()
  const latest = useRef(initial),
    dirty = useRef(false),
    timer = useRef<number | undefined>(undefined)
  const version = useRef(initial.updated)
  const extras = useRef(new Map<string, { film: Identity; info?: Metadata }>())
  const [staged, stage] = useState(() => new Map<string, { film: Identity; info?: Metadata }>())
  const catalogue = useMemo(() => {
    if (!staged.size) return base
    const films = new Map(base.films),
      matched = new Map(base.matched),
      meta = new Map(base.meta)
    for (const extra of staged.values()) {
      if (base.films.has(extra.film.key)) continue
      const { film, info } = extra
      if (!films.has(film.key)) films.set(film.key, film)
      if (film.tmdb && !matched.has(film.tmdb)) matched.set(film.tmdb, film)
      if (info && !meta.get(info.id)?.enriched) meta.set(info.id, info)
    }
    return { films, matched, meta }
  }, [base, staged])
  const [full, expand] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const saving = useRef<Promise<boolean>>(Promise.resolve(true))
  const flush = useCallback(() => {
    clearTimeout(timer.current)
    if (!dirty.current) return saving.current
    dirty.current = false
    const draft = latest.current
    const additions = draft.items
      .map((i) => extras.current.get(i.film))
      .filter((value) => value !== undefined)
    const keys = [
      draft.key,
      ...additions.flatMap(({ film }) =>
        film.tmdb ? [film.key, 'meta:' + film.tmdb] : [film.key],
      ),
    ]
    const needs: Identity[] = []
    say('Saving…')
    let committed = 0
    const task = change(
      mode,
      (rows) => {
        const old = rows.get(draft.key)
        if (old?.kind !== 'collection' || old.updated !== version.current)
          throw Error('This exhibition changed elsewhere. Reopen it before editing.')
        for (const { film, info } of additions) {
          if (!rows.has(film.key)) rows.set(film.key, film)
          if (!film.tmdb) continue
          const cached = rows.get('meta:' + film.tmdb)
          if (cached?.kind === 'meta' && completeMetadata(cached)) continue
          if (info?.id === film.tmdb && (!cached || info.enriched)) rows.set(info.key, info)
          if (!completeMetadata(info) && !film.failed) needs.push(film)
        }
        const updated = Math.max(Date.now(), old.updated + 1)
        rows.set(draft.key, {
          ...draft,
          title: draft.title.trim() ? draft.title : 'Untitled exhibition',
          updated,
          manual: true,
        })
        committed = updated
      },
      [...new Set(keys)],
    )
      .then(() => {
        version.current = committed
        for (const { film } of additions) extras.current.delete(film.key)
        const phase = useQueue.getState()[mode].phase
        if (needs.length && !['paused', 'interrupted'].includes(phase))
          void start(mode, needs, new Map())
        if (latest.current === draft) say('Saved locally')
        return true
      })
      .catch((err: unknown) => {
        if (latest.current === draft) {
          dirty.current = true
          say(
            err instanceof Error && err.message.startsWith('This exhibition')
              ? err.message
              : 'Could not save. Retry before leaving.',
          )
        }
        return false
      })
    saving.current = task
    return task
  }, [mode])
  useEffect(() => {
    function save() {
      void flush()
    }
    function hidden() {
      if (document.hidden) save()
    }
    window.addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', hidden)
      save()
    }
  }, [flush])
  function update(delta: Partial<Collection>) {
    const next = { ...latest.current, ...delta }
    if (incomplete(next)) next.ready = false
    latest.current = next
    dirty.current = true
    set(next)
    say('Unsaved changes')
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void flush(), 450)
  }
  function add(film: Identity, info?: Metadata) {
    if (
      latest.current.items.some(
        (i) =>
          i.film === film.key || (film.tmdb && catalogue.films.get(i.film)?.tmdb === film.tmdb),
      )
    )
      return
    extras.current.set(film.key, { film, info })
    stage(new Map(extras.current))
    update({ items: [...latest.current.items, { film: film.key, note: '' }] })
    void flush()
  }
  async function leave(to: string) {
    wait(true)
    if (await flush()) navigate(to)
    else wait(false)
  }
  const tools = useRef<HTMLDivElement>(null)
  function stepTo(n: number) {
    go(n)
    tools.current?.focus({ preventScroll: true })
    tools.current?.scrollIntoView({ block: 'start' })
  }
  const warning = incomplete(c)
  return (
    <div className="cur-studio">
      <header>
        <button onClick={() => void leave(path)}>← Personal Exhibitions</button>
        <h1>The Curatorial Studio.</h1>
        <div className="cur-actions">
          <span role="status">
            {status} · {c.ready ? 'Ready' : 'Draft'} · Private
          </span>
          <button
            disabled={busy}
            onClick={() => {
              update({ ready: false })
              void flush()
            }}
          >
            Save draft
          </button>
          <button
            className="cur-primary"
            disabled={busy || !!warning}
            onClick={() => {
              update({ ready: true })
              void flush()
            }}
          >
            Mark ready
          </button>
          <button disabled={busy} onClick={() => void leave(route(c.key))}>
            View exhibition ↗
          </button>
        </div>
        {warning && <p>{warning}</p>}
      </header>
      <div className="cur-desk" data-preview={step === 4}>
        <div className="cur-tools" ref={tools} tabIndex={-1}>
          <div className="cur-steps">
            {steps.map((name, i) => (
              <button key={name} aria-pressed={step === i} onClick={() => go(i)}>
                {number(i + 1)} / {name}
              </button>
            ))}
          </div>
          <h2>{steps[step]}</h2>
          {step === 0 &&
            fields.map((key, i) => (
              <label key={key}>
                {
                  [
                    'Exhibition title',
                    'Subtitle',
                    'Short description',
                    'Curatorial introduction',
                    'Curator name',
                    'Closing statement',
                  ][i]
                }
                <textarea
                  value={c[key] ?? ''}
                  rows={[1, 2, 3, 8, 1, 4][i]}
                  maxLength={[150, 200, 600, undefined, 120, undefined][i]}
                  onChange={(e) => update({ [key]: e.target.value })}
                />
              </label>
            ))}
          {step === 1 && <Direction c={c} catalogue={catalogue} update={update} />}
          {step === 2 && <FilmPicker items={c.items} catalogue={catalogue} mode={mode} add={add} />}
          {step === 3 && <Arrangement c={c} catalogue={catalogue} update={update} />}
          {step === 4 && (
            <p>Review the sequence below. Choose any section above to continue editing.</p>
          )}
          <div className="cur-actions">
            {step > 0 && <button onClick={() => stepTo(step - 1)}>← Back</button>}
            {step < 4 && (
              <button onClick={() => stepTo(step + 1)}>Next · {steps[step + 1]} →</button>
            )}
          </div>
        </div>
        <aside className="cur-live" aria-label="Live exhibition preview">
          <div className="cur-actions">
            <span className="cur-label">Live preview</span>
            <button
              onClick={() => {
                expand(true)
                dialog.current?.showModal()
              }}
            >
              Full-screen preview ↗
            </button>
          </div>
          <div className="cur-scroll" tabIndex={0}>
            <Presentation c={c} catalogue={catalogue} />
          </div>
        </aside>
      </div>
      <dialog
        ref={dialog}
        aria-label="Full-screen preview"
        className="cur-dialog"
        onClose={() => expand(false)}
      >
        <button onClick={() => dialog.current?.close()}>← Return to Studio</button>
        {full && <Presentation c={c} catalogue={catalogue} />}
      </dialog>
    </div>
  )
}
