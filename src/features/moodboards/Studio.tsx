import { litFrame } from '../colour/lighting'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Label } from '../../shared/ui/Primitives'
import { films } from '../atlas/content'
import { imageBase } from '../films/imageSources'
import { create, key, starters, type Board } from './board'
import { store } from './storage'
import { Atelier, launch } from './Atelier'
import { formats } from './creative'
import { Editor } from './Editor'
import '../films/archive.css'
import './studio.css'

export default function Studio({ creative = false }: { creative?: boolean }) {
  const [params, navigate] = useSearchParams()
  const [filter, refine] = useState('')
  const [sort, order] = useState<'created' | 'updated'>('updated')
  const [active, open] = useState<{ board: Board; existing: boolean }>()
  const [loading, wait] = useState(false)
  const [failure, fail] = useState('')
  useEffect(() => {
    if (!creative || !params.size) return
    const controller = new AbortController()
    const { signal } = controller
    fail('')
    wait(true)
    const project = params.get('project')
    const starting = project
      ? store().then((boards) => {
          const b = boards.find((b) => b.key === project && b.art)
          if (!b) throw Error('This creative project is unavailable on this device.')
          return b
        })
      : launch(params, signal)
    starting
      .then((board) => {
        if (!signal.aborted) open({ board, existing: !!project })
      })
      .catch((e) => {
        if (!signal.aborted) fail(e instanceof Error ? e.message : 'Cannot open this selection.')
      })
      .finally(() => {
        if (!signal.aborted) wait(false)
      })
    return () => controller.abort()
  }, [creative, params])

  const [all, list] = useState<Board[]>([])
  const boards = all
    .filter((b) => !!b.art === creative && (!filter || b.art?.format === filter))
    .sort((a, b) => b[sort] - a[sort])
  const name = creative ? 'Creative Studio' : 'Cinematic Moodboards'
  const [message, say] = useState('')
  const stage = useRef<HTMLDivElement>(null)
  const change = useCallback(async (action?: Board | string) => {
    try {
      list(await store(action))
      say('')
      return true
    } catch {
      say('Local project storage unavailable. Check available space or export a PNG.')
      return false
    }
  }, [])
  useEffect(() => {
    void change()
  }, [change])
  function show(board?: Board, existing = false) {
    open(board ? { board, existing } : undefined)
    requestAnimationFrame(() => {
      stage.current?.focus({ preventScroll: true })
      stage.current?.scrollIntoView({ block: 'start' })
    })
  }
  return (
    <article className="mb">
      <title>{name + ' — Cinematheque'}</title>
      <div className="folio">
        <Label>{name}</Label>
        <Link to={creative ? '/colour/moodboards' : '/studio'}>
          {creative ? 'Cinematic Moodboards' : 'Creative Studio'} ↗
        </Link>
        <Link to="/colour">The Colour of Cinema ↗</Link>
      </div>
      <div ref={stage} tabIndex={-1}>
        {failure && <p role="alert">{failure}</p>}
        {loading ? (
          <p role="status">Opening your selection…</p>
        ) : active ? (
          <Editor
            key={active.board.key}
            initial={active.board}
            existing={active.existing}
            save={change}
            reopen={(b) => show(b, true)}
            close={() => {
              if (params.size) navigate({}, { replace: true })
              show()
            }}
          />
        ) : (
          <>
            {creative ? (
              <Atelier show={show} />
            ) : (
              <>
                {' '}
                <header>
                  <h1>
                    Fragments of <em>Cinema.</em>
                  </h1>
                  <div>
                    <p>Collect the images, colours and ideas that stay with you.</p>
                    <div className="mb-tools">
                      <button onClick={() => show(create())}>
                        Create a moodboard · Blank canvas ↗
                      </button>
                      <a href="#saved-boards">Saved moodboards ({boards.length}) ↓</a>
                    </div>
                  </div>
                </header>
                <section>
                  <Label>Six starting points · Editable templates</Label>
                  <div className="mb-templates">
                    {starters.map((starter) => {
                      return (
                        <button key={starter[0]} onClick={() => show(create(starter))}>
                          <div className="mb-cover">
                            {starter[2].map((id, i) => {
                              const path = films[id].backdrop
                              const base = path && imageBase(path)
                              if (!base) return null
                              return (
                                <img
                                  key={i}
                                  src={base + 'w300' + path}
                                  alt=""
                                  loading="lazy"
                                  onError={(e) => {
                                    e.currentTarget.hidden = true
                                  }}
                                />
                              )
                            })}
                          </div>
                          <Label>{starter[1]}</Label>
                          <strong>{starter[0]} ↗</strong>
                        </button>
                      )
                    })}
                  </div>
                </section>
              </>
            )}{' '}
            <section id="saved-boards" tabIndex={-1}>
              <h2>{creative ? 'Saved projects' : 'Saved moodboards'}</h2>
              {creative && (
                <div className="mb-tools">
                  <select
                    aria-label="Filter projects"
                    value={filter}
                    onChange={(e) => refine(e.target.value)}
                  >
                    <option value="">All formats</option>
                    {formats.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort projects"
                    value={sort}
                    onChange={(e) => order(e.target.value as typeof sort)}
                  >
                    <option value="updated">Recently modified</option>
                    <option value="created">Recently created</option>
                  </select>
                </div>
              )}
              <p role="status">{message}</p>
              {!boards.length && <p>Your first save starts autosaving in this browser.</p>}
              {boards.map((b, i) => (
                <article
                  className="mb-row"
                  key={b.key}
                  ref={creative && i === 0 && b.thumbnail ? litFrame : undefined}
                  data-thumbnail={b.key + '-' + b.updated}
                  data-field={creative && i === 0 && b.thumbnail ? '' : undefined}
                >
                  {b.thumbnail && <img className="mb-thumbnail" alt="" src={b.thumbnail} />}
                  <div>
                    <Label>
                      {b.art?.format ?? b.layout} · {new Date(b.updated).toLocaleDateString()}
                    </Label>
                    <h3>{b.title || (creative ? 'Untitled project' : 'Untitled moodboard')}</h3>
                  </div>
                  <div className="mb-tools">
                    <button onClick={() => show(b, true)}>Open ↗</button>
                    {!creative && (
                      <Link to={'/studio?board=' + encodeURIComponent(b.key)}>
                        Create artwork ↗
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        const title = window
                          .prompt(creative ? 'Project title' : 'Moodboard title', b.title)
                          ?.trim()
                        if (title)
                          void change({ ...b, title: title.slice(0, 100), updated: Date.now() })
                      }}
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => {
                        const now = Date.now()
                        void change({
                          ...b,
                          title: b.title + ' · Copy',
                          key: key(),
                          created: now,
                          updated: now,
                        })
                      }}
                    >
                      Duplicate
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm('Delete “' + b.title + '” from this browser?'))
                          void change(b.key)
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </section>
          </>
        )}
      </div>
    </article>
  )
}
