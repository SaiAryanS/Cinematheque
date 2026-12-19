import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Label } from '../../shared/ui/Primitives'
import { Attribution } from '../../shared/ui/Attribution'
import { observeFrame } from '../../shared/motion/atmosphere'
import { films } from '../atlas/content'
import type { Source } from '../colour/library'
import { Library } from '../moodboards/Library'
import { create, image } from '../moodboards/board'
import { store } from '../moodboards/storage'
import { analyse } from '../colour/image'
import { hex, type Swatch } from '../colour/palette'
import { usePictures } from '../moodboards/assets'
import { Viewer, guides } from './Viewer'
import {
  formats,
  studies,
  history,
  ratioName,
  fresh,
  framing,
  crop,
  studyProject,
  comparison,
  type Frame,
} from './framing'
import '../films/archive.css'
import '../moodboards/studio.css'
import './theatre.css'

const local: Source = { kind: 'backdrop', mode: 'fixture', path: 'spectator' }
function Controls({ f, set }: { f: Frame; set: (patch: Partial<Frame>) => void }) {
  const format = formats.find(([r]) => r === f.ratio)
  return (
    <>
      <div className="ar-row">
        <select
          aria-label="Screen proportions"
          value={f.ratio}
          onChange={(e) => set({ ratio: +e.target.value })}
        >
          {formats.map(([r, name]) => (
            <option key={r} value={r}>
              {ratioName(r)} · {name}
            </option>
          ))}
          {!format && <option value={f.ratio}>{ratioName(f.ratio)} · Custom</option>}
        </select>
        <button onClick={() => set({ fit: !f.fit })}>
          {f.fit ? 'Switch to crop' : 'Fit whole image'}
        </button>
        <button onClick={() => set(fresh(f.ratio))}>Reset framing</button>
      </div>
      <p>
        {format?.[2] ??
          'Custom study. Compare the space above a subject with the space beside them.'}
      </p>
      <div className="ar-row">
        {(['x', 'y', 'zoom', 'ratio'] as const).map((k, i) => (
          <label key={k}>
            {['Horizontal', 'Vertical', 'Zoom', 'Custom ratio'][i]} ·{' '}
            {k === 'ratio' ? ratioName(f.ratio) : f[k] + '%'}
            <input
              type="range"
              min={k === 'ratio' ? 0.5 : k === 'zoom' ? 100 : 0}
              max={k === 'ratio' ? 3 : k === 'zoom' ? 250 : 100}
              step={k === 'ratio' ? 0.01 : 1}
              disabled={k === 'zoom' && f.fit}
              value={k === 'zoom' && f.fit ? 100 : f[k]}
              onChange={(e) => set({ [k]: +e.target.value })}
            />
          </label>
        ))}
      </div>
    </>
  )
}
function Swatches({ name, values }: { name: string; values: Swatch[] }) {
  return (
    <div>
      <Label>{name}</Label>
      <div className="ar-swatches">
        {values.map((c, i) => (
          <span key={i}>
            <i style={{ background: hex(c.rgb) }} />
            {hex(c.rgb)}
            <br />
            {c.coverage?.toFixed(1)}%
          </span>
        ))}
      </div>
    </div>
  )
}
function Screening({
  canvas,
  frame,
  set,
  title,
  ambient,
}: {
  canvas: HTMLCanvasElement
  frame: Frame
  set: (patch: Partial<Frame>) => void
  title: string
  ambient?: string
}) {
  const screen = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [hidden, hide] = useState(false)
  const [open, display] = useState(false)
  const [texture, toggle] = useState(false)
  const [notice, say] = useState('')
  const [full, update] = useState(false)
  useEffect(() => {
    const changed = () => update(document.fullscreenElement === screen.current)
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [])
  return (
    <>
      <button
        onClick={() => {
          display(true)
          dialog.current?.showModal()
        }}
      >
        Enter screening room ↗
      </button>
      <dialog
        aria-label={'Screening · ' + title}
        ref={dialog}
        className="ar-room"
        onClose={() => {
          display(false)
          hide(false)
          say('')
          if (document.fullscreenElement === screen.current) void document.exitFullscreen()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') dialog.current?.close()
          if (hidden && e.key === 'Enter') {
            e.preventDefault()
            hide(false)
          }
        }}
      >
        <div className="ar-screen" ref={screen}>
          {open && (
            <div
              className="ar-projection"
              role="button"
              tabIndex={0}
              aria-label="Toggle screening controls"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.stopPropagation()
                  hide(!hidden)
                }
              }}
              ref={observeFrame}
              data-grain={texture}
              style={{ boxShadow: '0 0 6rem ' + (ambient ?? '#B76A60') + '44' }}
              onClick={() => hide(!hidden)}
            >
              <Viewer canvas={canvas} frame={frame} mask={false} enabled={[]} />
            </div>
          )}
          <div hidden={hidden}>
            <div className="ar-row">
              <button onClick={() => dialog.current?.close()}>Exit screening</button>
              <button
                onClick={() => {
                  dialog.current?.querySelector<HTMLElement>('.ar-projection')?.focus()
                  hide(true)
                }}
              >
                Hide controls · tap image or press Enter to restore
              </button>
              <button aria-pressed={texture} onClick={() => toggle(!texture)}>
                Projector texture
              </button>
              {document.fullscreenEnabled && (
                <button
                  onClick={async () => {
                    try {
                      if (full) await document.exitFullscreen()
                      else await screen.current?.requestFullscreen()
                    } catch {
                      say('Fullscreen unavailable. Continue in the darkened room.')
                    }
                  }}
                >
                  {full ? 'Leave fullscreen' : 'Fullscreen'}
                </button>
              )}
            </div>
            <p role="status">{notice}</p>
            <Controls f={frame} set={set} />
          </div>
        </div>
      </dialog>
    </>
  )
}
export default function Theatre() {
  const [source, choose] = useState<Source>(local)
  const [a, A] = useState(fresh(1.85)),
    [b, B] = useState(fresh(2.39))
  const [compare, split] = useState(false),
    [sync, lock] = useState(true),
    [mask, reveal] = useState(false)
  const [enabled, toggle] = useState<number[]>([])
  const [rights, allow] = useState(false)
  const [notice, say] = useState('')
  const [busy, wait] = useState(false)
  const [colours, show] = useState<{
    source: Source
    whole: Swatch[]
    a: Frame
    b: Frame
    first: Swatch[]
    second?: Swatch[]
  }>()
  const task = useRef<AbortController | null>(null)
  const navigate = useNavigate()
  const board = useMemo(() => ({ ...create(), items: [image(source)] }), [source])
  const { pictures, retry } = usePictures(board)
  const canvas = pictures?.images.get(source.path)
  const title =
    source.film?.title ??
    (source.upload ? 'Local photograph' : 'The Spectator · fictional museum study')
  const study = studies.find(([id]) => id === source.film?.id)
  const palette = colours?.source === source ? colours : undefined
  const first = palette?.a === a ? palette.first : undefined,
    second = palette?.b === b ? palette.second : undefined
  useEffect(() => () => task.current?.abort(), [a, b, source, compare])
  function pick(s: Source, r = 1.85) {
    choose(s)
    A(fresh(r))
    B(fresh(r === 2.39 ? 1.37 : 2.39))
    allow(false)
    say('')
    show(undefined)
  }
  function change(index: number, patch: Partial<Frame>) {
    const set = index ? B : A,
      other = index ? A : B
    set((old) => ({ ...old, ...patch }))
    if (sync && (patch.x != null || patch.y != null))
      other((old) => ({ ...old, x: patch.x ?? old.x, y: patch.y ?? old.y }))
  }
  async function sample() {
    if (!canvas) return
    task.current?.abort()
    const job = new AbortController()
    task.current = job
    say('Sampling colours…')
    function read(c: HTMLCanvasElement, path: string) {
      return new Promise<Swatch[]>((resolve, reject) => {
        job.signal.throwIfAborted()
        const stop = analyse(c, { kind: 'upload', path }, 6, (result) => {
          if (result) resolve(result.colours)
          else reject(Error())
        })
        if (stop)
          job.signal.addEventListener(
            'abort',
            () => {
              stop()
              reject(Error())
            },
            { once: true },
          )
      })
    }
    try {
      const path = source.path
      const whole = palette?.whole ?? (await read(canvas, path))
      const sampleFrame = (frame: Frame) =>
        frame.fit ? whole : read(crop(canvas, frame), JSON.stringify([path, frame]))
      const first = await sampleFrame(a)
      const second = compare ? await sampleFrame(b) : undefined
      if (!job.signal.aborted) show({ source, whole, a, b, first, second })
    } catch {
      if (!job.signal.aborted) say('Palette unavailable. Try another image.')
      return
    } finally {
      if (job.signal.aborted && task.current === job) say('Framing changed. Sample again.')
    }
    if (!job.signal.aborted) say('')
  }
  async function send(f?: Frame) {
    if (!canvas || busy) return
    wait(true)
    say('')
    try {
      if (f) {
        const project = studyProject(
          source,
          title + ' · ' + ratioName(f.ratio),
          f,
          (f === a ? first : second)?.map((c) => hex(c.rgb)),
        )
        await store(project)
        void navigate('/studio?project=' + encodeURIComponent(project.key))
      } else {
        await comparison(canvas, source, title, [a, b])
        say('Comparison prepared without guides.')
      }
    } catch {
      say(
        f
          ? 'Project unavailable. Check local storage.'
          : 'Could not prepare the comparison. Try another image.',
      )
    } finally {
      wait(false)
    }
  }
  return (
    <article className="theatre">
      <title>Aspect Ratio Theatre — Cinematheque</title>
      <div className="folio">
        <Label>Aspect Ratio Theatre</Label>
        <Link to="/colour">The Colour of Cinema ↗</Link>
      </div>
      <header data-dissolve="">
        <h1>
          The Shape of <em>Cinema.</em>
        </h1>
        <p>Every frame is a decision.</p>
      </header>
      <div className="ar-row">
        <details className="ar-picker">
          <summary>Choose a film or local image</summary>
          <div className="mb">
            <Library
              imagesOnly
              replace
              place={(s) => {
                pick(s)
                document.getElementById('ar-lab')?.focus()
              }}
              ink="#FFF0DC"
              add={() => {}}
              tint={() => {}}
            />
          </div>
        </details>
        <a href="#ar-studies">Framing studies ↓</a>
        <a href="#ar-history">Screen history ↓</a>
      </div>
      <section id="ar-lab" tabIndex={-1}>
        <h2>{title}</h2>
        {study && <p>{study[2]}</p>}
        <p>
          Simulated framing. A publicity still or TMDB backdrop may already be cropped. These masks
          cannot reconstruct a theatrical or IMAX presentation.
        </p>
        <div className="ar-row">
          <button aria-pressed={compare} onClick={() => split(!compare)}>
            Compare A / B
          </button>
          <button aria-pressed={mask} onClick={() => reveal(!mask)}>
            Show source boundaries
          </button>
          {compare && (
            <label>
              <input
                type="checkbox"
                checked={sync}
                onChange={(e) => {
                  lock(e.target.checked)
                  if (e.target.checked) B({ ...b, x: a.x, y: a.y })
                }}
              />{' '}
              Link focal positions
            </label>
          )}
          {canvas && (
            <Screening
              canvas={canvas}
              title={title}
              frame={a}
              set={(p) => change(0, p)}
              ambient={
                first?.[0]
                  ? hex(first[0].rgb)
                  : palette?.whole[0]
                    ? hex(palette.whole[0].rgb)
                    : undefined
              }
            />
          )}
        </div>
        <details>
          <summary>Composition guides · {enabled.length}</summary>
          <p>
            Try these as questions about balance. Safe areas are illustrative insets of 10% for
            titles and 5% for action.
          </p>
          <div className="ar-row">
            {guides.map((name, i) => (
              <label key={name}>
                <input
                  type="checkbox"
                  checked={enabled.includes(i)}
                  onChange={(e) =>
                    toggle(e.target.checked ? [...enabled, i] : enabled.filter((v) => v !== i))
                  }
                />{' '}
                {name}
              </label>
            ))}
            <button onClick={() => toggle([])}>Clear guides</button>
          </div>
        </details>
        {canvas ? (
          <div className="ar-pair">
            {(compare ? [a, b] : [a]).map((f, i) => (
              <section key={i} aria-label={'Frame ' + (i ? 'B' : 'A')}>
                <Viewer canvas={canvas} frame={f} mask={mask} enabled={enabled} />
                <Label>
                  {i ? 'B' : 'A'} · {ratioName(f.ratio)} · {f.fit ? 'Fit' : 'Crop'} ·{' '}
                  {framing(canvas, f).retained.toFixed(1)}% retained
                </Label>
                <Controls f={f} set={(patch) => change(i, patch)} />
              </section>
            ))}
          </div>
        ) : pictures ? (
          <div role="alert">
            {pictures.errors.join(' ')} <button onClick={retry}>Retry</button>{' '}
            <button onClick={() => pick(local)}>Use museum study</button>
          </div>
        ) : (
          <p role="status">Preparing image…</p>
        )}
        {compare && (
          <p>
            Follow one subject across both frames. Which surroundings disappear? Notice how the
            empty space changes the balance.
          </p>
        )}
        {canvas && (
          <>
            <div className="ar-row">
              <button onClick={sample}>Compare palettes</button>
              <button disabled={busy} onClick={() => send(a)}>
                Edit A in Creative Studio ↗
              </button>
              {compare && (
                <button disabled={busy} onClick={() => send(b)}>
                  Edit B in Creative Studio ↗
                </button>
              )}
            </div>
            {palette && (
              <div className="ar-colours">
                <Swatches name="Complete source" values={palette.whole} />
                {first && <Swatches name="Frame A" values={first} />}
                {compare && second && <Swatches name="Frame B" values={second} />}
              </div>
            )}
            {compare && (
              <div className="ar-row">
                {source.mode === 'live' && (
                  <label>
                    <input
                      type="checkbox"
                      checked={rights}
                      onChange={(e) => allow(e.target.checked)}
                    />{' '}
                    Include TMDB artwork I have permission to use
                  </label>
                )}
                <button
                  disabled={busy || (source.mode === 'live' && !rights)}
                  onClick={() => send()}
                >
                  Comparison PNG · no guides ↓
                </button>
              </div>
            )}
          </>
        )}
        <p role="status">{notice}</p>
      </section>
      <section id="ar-studies">
        <Label>Four exercises · Suggested crops</Label>
        <h2>Look again.</h2>
        <div className="ar-studies">
          {studies.map(([id, r, note]) => {
            const f = films[id]
            return (
              <button
                key={id}
                onClick={() => {
                  pick(
                    {
                      mode: 'live',
                      kind: 'backdrop',
                      path: f.backdrop!,
                      film: { id, title: f.title, year: f.year },
                    },
                    r,
                  )
                  document.getElementById('ar-lab')?.focus()
                }}
              >
                <small>
                  {f.year} · Try {ratioName(r)}
                </small>
                <strong>{f.title} ↗</strong>
                {note}
              </button>
            )
          })}
        </div>
      </section>
      <section id="ar-history">
        <h2>A history of the frame.</h2>
        <dl>
          {history.map(([label, copy]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{copy}</dd>
            </div>
          ))}
        </dl>
        <div className="ar-row">
          <a href="https://ico-assets-live.s3.eu-west-1.amazonaws.com/wp-content/uploads/2020/10/27080201/ICO_Online-Guide_Film-Projection_FINAL.pdf#page=27">
            Independent Cinema Office · Projection guide ↗
          </a>
          <a href="https://www.imax.com/">IMAX · Expanded framing ↗</a>
        </div>
      </section>
      <Attribution />
    </article>
  )
}
