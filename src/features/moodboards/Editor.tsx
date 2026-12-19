import { useMemo, useEffect, useRef, useState } from 'react'
import { Attribution } from '../../shared/ui/Attribution'
import { image, label, layouts, presets, sizes, type Board, type Item, type Preset } from './board'
import { external, fonts, geometry, paint, exportBoard, resolution } from './render'
import { usePictures, extract } from './assets'
import { visible, convert, type Format } from './creative'
import { Controls, Credits, DirectorFilms } from './Controls'
import { Library } from './Library'

function Range({
  name,
  value,
  set,
  min = 0,
  max = 100,
}: {
  name: string
  value: number
  set: (n: number) => void
  min?: number
  max?: number
}) {
  return (
    <label>
      {name} · {value}
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  )
}
export function Editor({
  initial,
  existing,
  save,
  close,
  reopen,
}: {
  initial: Board
  existing: boolean
  save: (b: Board) => Promise<boolean>
  close: () => void
  reopen: (board: Board) => void
}) {
  const [board, set] = useState(initial)
  const [past, remember] = useState<Board[]>([])
  const [future, forward] = useState<Board[]>([])
  const [index, select] = useState(0)
  const [working, tint] = useState('#B69A68')
  const [replace, replacing] = useState(false)
  const [permitted, allow] = useState('')
  const [error, fail] = useState('')
  const [notice, say] = useState('')
  const [saved, record] = useState<Board | undefined>(existing ? initial : undefined)
  const [rendered, done] = useState<Board>()
  const [exporting, work] = useState(false)
  const [mix, mixing] = useState<string[]>([])
  const [panel, fold] = useState(false)
  const [inspector, hide] = useState(false)
  const [automatic, auto] = useState(
    !existing &&
      initial.layout === 'The Colour Study' &&
      (!initial.art ||
        (initial.art.format === 'Colour Composition' &&
          initial.items.some((v) => v.kind === 'Image') &&
          !initial.items.some((v) => v.kind === 'Palette'))),
  )
  const ref = useRef<HTMLCanvasElement>(null)
  const library = useRef<HTMLElement>(null)
  const drag = useRef<number | null>(null)
  const { items } = board
  const current = items[index]
  const art = board.art
  const scene = useMemo(() => (art ? { ...board, items: visible(board) } : board), [board, art])
  const [guides, guide] = useState(false)
  const [jpeg, encode] = useState(false)
  const [quality, adjust] = useState(92)
  const { pictures, retry } = usePictures(scene)
  const missing = (item: Item) =>
    item.kind === 'Image' && pictures && !pictures.images.has(item.source.path)
  const [width, height] = resolution(board)
  const remote = external(scene)
  const selection = JSON.stringify(
    scene.items
      .flatMap((item) =>
        item.kind === 'Image' && item.source.mode === 'live' ? [item.source.path] : [],
      )
      .sort(),
  )
  const rights = permitted === selection
  const changed = saved !== board
  const dirty = useRef<Board | null>(null)
  const [storage, warn] = useState('')
  const thumbnailFor = useRef<Board | null>(initial.thumbnail ? initial : null)
  function snapshot(b: Board) {
    if (!b.art || !ref.current || rendered !== b || !pictures || pictures.errors.length) return b
    try {
      const thumb = document.createElement('canvas')
      thumb.width = Math.round((240 * width) / Math.max(width, height))
      thumb.height = Math.round((240 * height) / Math.max(width, height))
      const ctx = thumb.getContext('2d')
      if (!ctx) return b
      ctx.drawImage(ref.current, 0, 0, thumb.width, thumb.height)
      const thumbnail = thumb.toDataURL('image/jpeg', 0.82)
      if (!thumbnail.startsWith('data:image/jpeg;')) return b
      thumbnailFor.current = b
      return { ...b, thumbnail }
    } catch {
      return b
    }
  }
  async function copy(format: Format) {
    if (changed && saved && !(await persist(board))) return
    const next = convert(board, format)
    if (await save(next)) reopen(next)
    else warn('Could not store the new project.')
  }
  async function persist(b: Board) {
    const ok = await save(snapshot(b))
    if (ok) {
      record(b)
      warn('')
      if (dirty.current === b) dirty.current = null
    } else warn('Could not save locally. Check storage and try again.')
    return ok
  }
  const latest = useRef(snapshot)
  useEffect(() => {
    latest.current = snapshot
  })
  useEffect(() => {
    if (!art || saved !== board || rendered !== board || thumbnailFor.current === board) return
    const next = latest.current(board)
    if (next !== board) void save(next)
  }, [art, saved, rendered, board, pictures, save])
  useEffect(() => {
    if (!saved || !changed) return
    dirty.current = board
    const timer = setTimeout(() => {
      void save(latest.current(board)).then((ok) => {
        if (ok) {
          record(board)
          warn('')
          if (dirty.current === board) dirty.current = null
        } else warn('Autosave failed. Check local storage.')
      })
    }, 650)
    return () => clearTimeout(timer)
  }, [board, changed, saved, save])
  useEffect(() => {
    const flush = () => {
      if (dirty.current) void save(latest.current(dirty.current))
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [save])
  useEffect(() => {
    if (!pictures) return
    let active = true
    const frame = setTimeout(
      () => {
        void fonts(scene)
          .then(() => {
            if (active) {
              paint(ref.current!, scene, pictures.images)
              fail('')
              done(board)
            }
          })
          .catch(() => {
            if (active) fail('Unable to draw this composition. Check fonts and images, then retry.')
          })
      },
      art ? 90 : 0,
    )
    return () => {
      active = false
      clearTimeout(frame)
    }
  }, [pictures, board, scene, art])
  const extraction = useRef<AbortController | null>(null)
  useEffect(() => () => extraction.current?.abort(), [])
  useEffect(() => {
    if (!automatic || !pictures || pictures.errors.length) return
    const controller = new AbortController()
    const sources = board.items.flatMap((v) => (v.kind === 'Image' ? [v.source] : []))
    void extract(sources, pictures.images, controller.signal)
      .then((values) => {
        if (!controller.signal.aborted) {
          auto(false)
          set({ ...board, items: [...board.items, { kind: 'Palette', values }] })
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          auto(false)
          say('Extract colours from an image to complete this study.')
        }
      })
    return () => controller.abort()
  }, [board, pictures, automatic])
  function apply(next: Board, i = index) {
    extraction.current?.abort()
    auto(false)
    mixing((old) =>
      old.filter((path) => next.items.some((v) => v.kind === 'Image' && v.source.path === path)),
    )
    set({ ...next, updated: Date.now() })
    select(Math.max(0, Math.min(i, next.items.length - 1)))
    replacing(false)
    say('')
  }
  function edit(patch: Partial<Board>, i = index) {
    remember([...past, board].slice(-30))
    forward([])
    apply({ ...board, ...patch }, i)
  }
  function update(item: Item) {
    edit({ items: items.map((v, i) => (i === index ? item : v)) })
  }
  function add(item: Item) {
    if (
      art?.format === 'Personal Top Four' &&
      item.kind === 'Image' &&
      items.filter((v) => v.kind === 'Image').length >= 4
    ) {
      say('Replace one of your four films first.')
      return
    }
    if (item.kind === 'Image' && item.source.mode === 'live') allow('')
    if (items.length >= 12) {
      say('A board holds up to twelve elements.')
      return
    }
    edit({ items: [...items, item] }, items.length)
    hide(false)
  }
  function move(from: number, to: number) {
    if (from === to || !items[from] || !items[to]) return
    const next = items.slice()
    next.splice(to, 0, next.splice(from, 1)[0]!)
    edit({ items: next }, to)
  }
  function choose(i: number) {
    select(i)
    replacing(false)
    hide(false)
  }
  async function colours(combined: boolean) {
    if (!pictures) return
    const sources = items.flatMap((v, i) =>
      v.kind === 'Image' && (combined ? mix.includes(v.source.path) : index === i)
        ? [v.source]
        : [],
    )
    if (combined && new Set(sources.map((s) => s.path)).size < 2) {
      say('Choose two different images.')
      return
    }
    if (!sources.length || sources.some((s) => !pictures.images.has(s.path))) {
      say('Choose loaded images first.')
      return
    }
    extraction.current?.abort()
    const controller = new AbortController()
    extraction.current = controller
    say('Extracting colours…')
    try {
      const values = await extract(sources, pictures.images, controller.signal)
      if (!controller.signal.aborted) add({ kind: 'Palette', values })
    } catch {
      if (!controller.signal.aborted) say('No readable colours. Try a different image.')
    }
  }
  const boxes = geometry(scene)
  const soft = scene.items.some((v, i) => {
    if (v.kind !== 'Image') return false
    const image = pictures?.images.get(v.source.path)
    const box = boxes[i]!
    return (
      image &&
      (v.fit ? Math.min : Math.max)(box.w / image.width, box.h / image.height) *
        (v.fit ? 100 : v.zoom) >
        135
    )
  })
  const blank =
    !scene.items.length ||
    scene.items.every((v) =>
      v.kind === 'Image'
        ? false
        : v.kind === 'Palette'
          ? v.values.every((c) => c.toLowerCase() === board.background.toLowerCase())
          : v.ink.toLowerCase() === board.background.toLowerCase() ||
            (v.kind === 'Text' && !v.content.trim()),
    )
  const ready = !automatic && pictures && !pictures.errors.length && rendered === board && !error
  const dirtyText = saved
    ? changed
      ? 'Saving…'
      : 'Saved on this device'
    : 'Save to start autosaving'
  async function leave() {
    if (changed && saved && !(await persist(board))) return
    if (
      !saved &&
      items.length &&
      !window.confirm(
        art ? 'Leave without saving this project?' : 'Leave without saving this moodboard?',
      )
    )
      return
    close()
  }
  return (
    <section className="mb-editor">
      <div className="mb-tools">
        <button onClick={() => void leave()}>← {art ? 'Creative Studio' : 'Moodboards'}</button>
        <input
          aria-label={art ? 'Project title' : 'Moodboard title'}
          maxLength={100}
          value={board.title}
          onChange={(e) => edit({ title: e.target.value })}
        />
        <button
          disabled={!past.length}
          onClick={() => {
            forward([board, ...future])
            remember(past.slice(0, -1))
            apply(past.at(-1)!)
          }}
        >
          Undo
        </button>
        <button
          disabled={!future.length}
          onClick={() => {
            remember([...past, board])
            forward(future.slice(1))
            apply(future[0]!)
          }}
        >
          Redo
        </button>
        <button disabled={!board.title.trim()} onClick={() => void persist(board)}>
          Save
        </button>
        <small role="status">{storage || dirtyText}</small>
      </div>
      <div className="mb-work" data-left={!panel} data-right={!inspector}>
        <aside ref={library} tabIndex={-1} hidden={panel} aria-label="Asset library">
          <h2>Library</h2>
          {replace && <button onClick={() => replacing(false)}>Cancel replacement</button>}
          {art?.format === 'Director Tribute' && (
            <DirectorFilms
              id={art.director}
              add={add}
              identify={(director) => edit({ art: { ...art, director } })}
            />
          )}
          <Library
            add={add}
            ink={working}
            tint={tint}
            replace={replace}
            place={(source) => {
              if (source.mode === 'live') allow('')
              if (replace && current?.kind === 'Image')
                update({ ...current, source, credits: undefined, custom: undefined })
              else add(image(source))
            }}
          />
        </aside>
        <div className="mb-preview">
          <div className="mb-tools">
            <button aria-expanded={!panel} onClick={() => fold(!panel)}>
              Library
            </button>
            <span>
              {width} × {height}
            </span>
            <button aria-expanded={!inspector} onClick={() => hide(!inspector)}>
              Settings
            </button>
          </div>
          <div
            className="mb-paper"
            style={{
              aspectRatio: width + '/' + height,
              maxWidth: (72 * width) / height + 'vh',
              background: board.background,
            }}
          >
            <canvas
              ref={ref}
              aria-label={'Preview of ' + board.title}
              style={{ visibility: pictures ? 'visible' : 'hidden' }}
            />
            {!items.length && <p>Choose an image, a colour or a line of text.</p>}
            {guides && art?.format === 'Cinematic Wallpaper' && (
              <div className="mb-guides" aria-hidden="true">
                <span>Clock</span>
                <span>Notifications</span>
              </div>
            )}
            {boxes.map(({ x, y, w, h }, position) => {
              const i = items.indexOf(scene.items[position]!)
              return (
                <button
                  key={i}
                  type="button"
                  draggable
                  aria-label={'Select ' + (i + 1) + ' ' + label(items[i]!)}
                  aria-pressed={index === i}
                  style={{
                    left: (x / width) * 100 + '%',
                    top: (y / height) * 100 + '%',
                    width: (w / width) * 100 + '%',
                    height: (h / height) * 100 + '%',
                  }}
                  onClick={() => choose(i)}
                  onDragStart={(e) => {
                    drag.current = i
                    e.dataTransfer.setData('text/plain', String(i))
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDragEnd={() => {
                    drag.current = null
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    if (drag.current !== null) move(drag.current, i)
                    drag.current = null
                  }}
                >
                  {missing(items[i]!) && <span>Image unavailable</span>}
                </button>
              )
            })}
          </div>
          <p role="status">
            {!pictures ? 'Loading images…' : error || pictures.errors.join(' · ') || notice}
          </p>
          {(error || !!pictures?.errors.length) && (
            <button
              onClick={() => {
                fail('')
                retry()
              }}
            >
              Retry images and fonts
            </button>
          )}
          <div className="mb-tools">
            {art && (
              <>
                <label>
                  File
                  <select
                    value={jpeg ? 'JPEG' : 'PNG'}
                    onChange={(e) => encode(e.target.value === 'JPEG')}
                  >
                    <option>PNG</option>
                    <option>JPEG</option>
                  </select>
                </label>
                {jpeg && <Range name="Quality" min={55} value={quality} set={adjust} />}
                {art.format === 'Cinematic Wallpaper' && (
                  <label>
                    <input
                      type="checkbox"
                      checked={guides}
                      onChange={(e) => guide(e.target.checked)}
                    />{' '}
                    Mobile safe areas · preview only
                  </label>
                )}
                {soft && (
                  <p>
                    At this crop and resolution, at least one image will be enlarged substantially.
                    A larger file cannot restore missing detail.
                  </p>
                )}
              </>
            )}
            {remote && (
              <label>
                <input
                  type="checkbox"
                  checked={rights}
                  onChange={(e) => allow(e.target.checked ? selection : '')}
                />{' '}
                Include TMDB images I have permission to use
              </label>
            )}
            <button
              disabled={!ready || blank || exporting || (remote && !rights)}
              onClick={async () => {
                work(true)
                try {
                  await exportBoard(ref.current!, scene, jpeg, quality)
                  say('Image prepared.')
                } catch (e) {
                  say(e instanceof Error ? e.message : 'Could not encode the PNG. Try again.')
                } finally {
                  work(false)
                }
              }}
            >
              Export {jpeg ? 'JPEG' : 'PNG'} ↓
            </button>
          </div>
          {blank && items.length > 0 && <p>Add visible content before exporting.</p>}
        </div>
        <aside hidden={inspector} aria-label="Board and element settings">
          <h2>Composition</h2>
          {art && (
            <Controls
              art={art}
              board={board}
              edit={edit}
              working={working}
              copy={(format) => void copy(format)}
            />
          )}
          <details open>
            <summary>Canvas</summary>
            {!art && (
              <>
                {' '}
                <label>
                  Layout
                  <select
                    value={board.layout}
                    onChange={(e) => edit({ layout: e.target.value as Board['layout'] })}
                  >
                    {layouts.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Format
                  <select
                    value={board.format}
                    onChange={(e) => edit({ format: e.target.value as Board['format'] })}
                  >
                    {Object.keys(sizes)
                      .slice(0, 4)
                      .map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                  </select>
                </label>
              </>
            )}
            <Range
              name="Margins"
              value={board.margin}
              max={140}
              set={(margin) => edit({ margin })}
            />
            <Range name="Spacing" value={board.gap} max={54} set={(gap) => edit({ gap })} />
            <label>
              Background
              <input
                type="color"
                value={board.background}
                onChange={(e) => edit({ background: e.target.value })}
              />
            </label>
            <button onClick={() => edit({ background: working })}>
              Use {working} as background
            </button>
            <label>
              <input
                type="checkbox"
                checked={board.captions}
                onChange={(e) => edit({ captions: e.target.checked })}
              />{' '}
              Film captions
            </label>
          </details>
          {current && (
            <details open>
              <summary>Selected element</summary>
              <label>
                Position
                <select value={index} onChange={(e) => choose(+e.target.value)}>
                  {items.map((v, i) => (
                    <option key={i} value={i}>
                      {i + 1} · {label(v)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="mb-tools">
                <button disabled={!index} onClick={() => move(index, index - 1)}>
                  Earlier
                </button>
                <button
                  disabled={index === items.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  Later
                </button>
                <button onClick={() => add({ ...current })}>Duplicate</button>
                <button onClick={() => edit({ items: items.filter((_, i) => i !== index) })}>
                  Remove
                </button>
              </div>
              {art && (
                <label>
                  <input
                    type="checkbox"
                    checked={!current.hidden}
                    onChange={(e) => update({ ...current, hidden: !e.target.checked })}
                  />{' '}
                  Visible
                </label>
              )}
              {art && current.kind === 'Image' && <Credits item={current} set={update} />}
              {current.kind === 'Image' && (
                <>
                  <button
                    onClick={() => {
                      fold(false)
                      replacing(true)
                      requestAnimationFrame(() => {
                        library.current?.querySelector('details')?.setAttribute('open', '')
                        library.current?.focus()
                      })
                    }}
                  >
                    Replace image
                  </button>
                  {art && (
                    <label>
                      <input
                        type="checkbox"
                        checked={!!current.fit}
                        onChange={(e) => update({ ...current, fit: e.target.checked })}
                      />{' '}
                      Fit entire image
                    </label>
                  )}
                  {!current.fit && (
                    <Range
                      name="Zoom"
                      value={current.zoom}
                      min={100}
                      max={250}
                      set={(zoom) => update({ ...current, zoom })}
                    />
                  )}
                  <Range
                    name="Horizontal focus"
                    value={current.x}
                    set={(x) => update({ ...current, x })}
                  />
                  <Range
                    name="Vertical focus"
                    value={current.y}
                    set={(y) => update({ ...current, y })}
                  />
                  {current.source.film && (
                    <label>
                      <input
                        type="checkbox"
                        checked={current.caption}
                        onChange={(e) => update({ ...current, caption: e.target.checked })}
                      />{' '}
                      Title and year
                    </label>
                  )}
                  <button onClick={() => void colours(false)}>Extract palette</button>
                  <label>
                    <input
                      type="checkbox"
                      checked={mix.includes(current.source.path)}
                      onChange={(e) =>
                        mixing(
                          e.target.checked
                            ? [...mix, current.source.path]
                            : mix.filter((v) => v !== current.source.path),
                        )
                      }
                    />{' '}
                    Include in colour mix
                  </label>
                  <button disabled={mix.length < 2} onClick={() => void colours(true)}>
                    Combine image colours
                  </button>
                </>
              )}
              {current.kind === 'Text' && (
                <>
                  <label>
                    Text
                    <textarea
                      maxLength={360}
                      rows={4}
                      value={current.content}
                      onChange={(e) => update({ ...current, content: e.target.value })}
                    />
                  </label>
                  <label>
                    Style
                    <select
                      value={current.preset}
                      onChange={(e) => {
                        const preset = e.target.value as Preset
                        update({ ...current, preset, size: presets[preset] })
                      }}
                    >
                      {Object.keys(presets).map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <Range
                    name="Type size"
                    value={current.size}
                    min={14}
                    max={166}
                    set={(size) => update({ ...current, size })}
                  />
                  <label>
                    Alignment
                    <select
                      value={current.align}
                      onChange={(e) =>
                        update({ ...current, align: e.target.value as typeof current.align })
                      }
                    >
                      <option value="left">Left</option>
                      <option value="center">Centre</option>
                      <option value="right">Right</option>
                    </select>
                  </label>
                </>
              )}
              {(current.kind === 'Text' || current.kind === 'Divider') && (
                <>
                  <label>
                    Ink
                    <input
                      type="color"
                      value={current.ink}
                      onChange={(e) => update({ ...current, ink: e.target.value })}
                    />
                  </label>
                  <button onClick={() => update({ ...current, ink: working })}>
                    Apply {working}
                  </button>
                </>
              )}
              {current.kind === 'Palette' && (
                <>
                  {art && (
                    <>
                      <label>
                        Geometry
                        <select
                          value={current.shape ?? 'Bands'}
                          onChange={(e) =>
                            update({
                              ...current,
                              shape: e.target.value as 'Bands' | 'Steps' | 'Circles',
                            })
                          }
                        >
                          <option>Bands</option>
                          <option>Circles</option>
                          <option>Steps</option>
                        </select>
                      </label>
                      {current.values.map((value, i) => (
                        <label key={i}>
                          Colour {i + 1}
                          <input
                            type="color"
                            value={value}
                            onChange={(e) =>
                              update({
                                ...current,
                                original: current.original ?? current.values,
                                values: current.values.map((v, j) =>
                                  i === j ? e.target.value : v,
                                ),
                              })
                            }
                          />
                        </label>
                      ))}
                      {current.original && (
                        <button
                          onClick={() =>
                            update({ ...current, values: current.original!, original: undefined })
                          }
                        >
                          Restore original colours
                        </button>
                      )}
                    </>
                  )}
                  <p>Choose a working colour</p>
                  <div className="mb-chips">
                    {current.values.map((c, i) => (
                      <button
                        key={i}
                        style={{ background: c }}
                        aria-label={'Use ' + c}
                        onClick={() => tint(c)}
                      />
                    ))}
                  </div>
                  <button
                    onClick={() =>
                      update({
                        ...current,
                        original: current.original ?? current.values,
                        values: [working],
                      })
                    }
                  >
                    Replace with {working}
                  </button>
                </>
              )}
            </details>
          )}
        </aside>
      </div>
      {remote && <Attribution />}
    </section>
  )
}
