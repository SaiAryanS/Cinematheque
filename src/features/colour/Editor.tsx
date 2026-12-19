import { observeFrame } from '../../shared/motion/atmosphere'
import { field } from './fields'
import { useEffect, useRef, useState } from 'react'
import { Label } from '../../shared/ui/Primitives'
import { analyse, draw } from './image'
import { hex, hsl, withLocks, type Analysis, type RGB, type Swatch } from './palette'
import { exportPalette, formats, type Format } from './export'
import { keyForPalette, type Source, type Palette } from './library'

const pct = (n: number) => n.toFixed(1) + '%'
function Measurements({ data }: { data: Analysis }) {
  const bars: [string, string[], number[]][] = [
    ['Temperature', ['Warm', 'Neutral', 'Cool'], data.temperature],
    ['Saturation', ['Muted', 'Moderate', 'Vivid'], data.saturation],
    ['Lightness', ['Dark', 'Middle', 'Light'], data.lightness],
  ]
  return (
    <details className="cc-measures">
      <summary>Read the image measurements</summary>
      <p>
        Dominant {hex(data.colours[0]!.rgb)}
        {data.accent && ' · Contrasting accent ' + hex(data.accent)}. Estimates describe the
        selected image before edits. Other frames may have very different colours.
      </p>
      <div className="cc-band" aria-hidden="true">
        {data.colours.map((c) => (
          <span key={hex(c.rgb)} style={{ width: c.coverage + '%', background: hex(c.rgb) }} />
        ))}
      </div>
      <p>{data.colours.map((c) => hex(c.rgb) + ' · ' + pct(c.coverage!)).join(' / ')}</p>
      <div className="cc-bars">
        {bars.map(([label, keys, values]) => (
          <div key={label}>
            <Label>{label}</Label>
            {values.map((v, i) => (
              <div key={keys[i]}>
                <span>
                  {keys[i]} · {pct(v)}
                </span>
                <meter min="0" max="100" value={v} aria-label={keys[i]} />
              </div>
            ))}
          </div>
        ))}
      </div>
      <p>
        Warm hues run from 300° through red to below 80°. Low channel contrast counts as neutral.
        Saturation and lightness are grouped into thirds. The accent balances contrast with area.
      </p>
    </details>
  )
}

export function Editor({
  source: initialSource,
  saved,
  write,
}: {
  source: Source
  saved?: Palette
  write: (p: Palette) => Promise<boolean>
}) {
  // The parent keys each editor by its exact image or saved revision.
  const [source] = useState(initialSource)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, loaded] = useState(false)
  const [failure, fail] = useState('')
  const [attempt, retry] = useState(0)
  const [size, resize] = useState(saved?.size ?? 6)
  const [analysis, setAnalysis] = useState<Analysis | undefined>(saved?.analysis)
  const [colours, edit] = useState<Swatch[]>(saved?.colours ?? [])
  const [name, rename] = useState(saved?.name ?? source.film?.title ?? source.path)
  const [identity, identify] = useState(saved && { key: saved.key, created: saved.created })
  const [format, choose] = useState<Format>('PNG')
  const [include, toggle] = useState(false)
  const [message, say] = useState('')
  const sampling = useRef<HTMLDivElement>(null)
  const [target, sample] = useState<number>()
  const [point, move] = useState([50, 50] as [number, number])
  const [busy, work] = useState(false)
  const [readError, report] = useState(false)
  useEffect(() => {
    if (target !== undefined) sampling.current?.focus({ preventScroll: true })
  }, [target])
  const locked = colours.filter((c) => c.locked).length
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    draw(source, canvas.current!, signal)
      .then(() => {
        if (!signal.aborted) loaded(true)
      })
      .catch((e) => {
        if (!signal.aborted)
          fail(
            (e instanceof Error ? e.message : 'Image unavailable') +
              '. Retry or choose a different image.',
          )
      })
    return () => controller.abort()
  }, [source, attempt])
  useEffect(() => {
    if (!ready || analysis) return
    try {
      return analyse(canvas.current!, source, size, (result) => {
        if (!result) {
          report(true)
          return
        }
        setAnalysis(result)
        edit((old) => withLocks(result.colours, old, size))
      })
    } catch {
      report(true)
    }
  }, [size, ready, source, analysis])
  function change(next: Swatch[]) {
    sample(undefined)
    edit(next)
    say('')
  }
  function swap(i: number, j: number) {
    const next = colours.slice()
    next[i] = colours[j]!
    next[j] = colours[i]!
    change(next)
  }
  function pick(x: number, y: number) {
    const c = canvas.current
    if (!c || target === undefined || !ready) return
    try {
      const pixel = c
        .getContext('2d')!
        .getImageData(
          Math.min(c.width - 1, Math.max(0, Math.floor((x * c.width) / 100))),
          Math.min(c.height - 1, Math.max(0, Math.floor((y * c.height) / 100))),
          1,
          1,
        ).data
      if (!pixel[3]) {
        say('Choose a visible pixel.')
        return
      }
      const rgb: RGB = [pixel[0]!, pixel[1]!, pixel[2]!]
      change(
        colours.map((v, i) =>
          i === target ? { rgb, locked: false, sampled: true, coverage: null } : v,
        ),
      )
      say('Sampled ' + hex(rgb))
    } catch {
      say('This image cannot be sampled.')
    }
  }
  async function output(save: boolean) {
    if (!analysis || !colours.length) return
    work(true)
    try {
      const updated = Date.now()
      const p: Palette = {
        key: identity?.key ?? keyForPalette(),
        created: identity?.created ?? updated,
        updated,
        name: name.trim() || 'Untitled palette',
        colours,
        size,
        source,
        analysis,
      }
      if (save) {
        if (await write(p)) {
          identify({ key: p.key, created: p.created })
          say('Palette saved on this device.')
        } else say('Cannot save. Check browser storage and available space.')
      } else {
        await exportPalette(p, format, include && ready ? canvas.current! : undefined)
        say('Export prepared.')
      }
    } catch {
      say('Export or save failed. Try again without the image.')
    } finally {
      work(false)
    }
  }
  return (
    <div className="cc-editor">
      <div className="cc-stage" data-field="" ref={observeFrame} style={field(analysis)}>
        <div className="cc-frame" hidden={!ready}>
          <canvas
            ref={canvas}
            aria-label={source.film?.title ?? 'Local image'}
            data-pick={target !== undefined}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              pick(
                ((e.clientX - rect.left) * 100) / rect.width,
                ((e.clientY - rect.top) * 100) / rect.height,
              )
            }}
          />
          {target !== undefined && <i style={{ left: point[0] + '%', top: point[1] + '%' }} />}
        </div>
        {!ready && (
          <p role="status">
            {failure || 'Opening the image…'}{' '}
            {failure && (
              <button
                onClick={() => {
                  fail('')
                  retry(attempt + 1)
                }}
              >
                Retry
              </button>
            )}
          </p>
        )}
      </div>
      {target !== undefined && (
        <div
          className="cc-tools"
          tabIndex={-1}
          ref={sampling}
          role="group"
          aria-label="Sample a pixel"
        >
          <p>Click the image to replace colour {target + 1}, or move the marker.</p>
          {point.map((v, i) => (
            <label key={i}>
              {i ? 'Vertical' : 'Horizontal'}
              <input
                type="range"
                value={v}
                min="0"
                max="100"
                step="0.1"
                onChange={(e) =>
                  move(i ? [point[0], +e.target.value] : [+e.target.value, point[1]])
                }
              />
            </label>
          ))}
          <button onClick={() => pick(...point)}>Sample marker</button>
          <button onClick={() => sample(undefined)}>Cancel</button>
        </div>
      )}
      <div className="cc-tools">
        <label>
          Palette size{' '}
          <select
            value={size}
            disabled={!ready || target !== undefined}
            onChange={(e) => {
              resize(+e.target.value)
              setAnalysis(undefined)
              report(false)
              say('')
            }}
          >
            {Array.from({ length: 8 }, (_, i) => i + 3).map((n) => (
              <option key={n} disabled={n < locked}>
                {n}
              </option>
            ))}
          </select>
        </label>
        {analysis && (
          <button onClick={() => change(analysis.colours)}>Restore extracted palette</button>
        )}
        <span>Locks keep colours when the size changes.</span>
      </div>
      {!analysis && ready && (
        <p role="status">
          {readError ? 'No readable pixels. Try another image.' : 'Measuring colours…'}
        </p>
      )}
      {analysis && (
        <>
          <div className="cc-band cc-ribbon" aria-hidden="true">
            {colours.map((c, i) => (
              <span key={i} style={{ flex: 1, background: hex(c.rgb) }} />
            ))}
          </div>
          {colours.some(
            (c, i) =>
              c.sampled || !analysis.colours[i] || hex(c.rgb) !== hex(analysis.colours[i]!.rgb),
          ) || colours.length !== analysis.colours.length ? (
            <p>Edited palette · Coverage refers to the original extraction.</p>
          ) : null}
          {analysis.colours.length < size && (
            <p>Fewer distinct colours were found in this image.</p>
          )}
          <ol className="cc-swatches">
            {colours.map((c, i) => {
              const value = hex(c.rgb)
              const [h, s, l] = hsl(c.rgb).map(Math.round)
              return (
                <li key={i} aria-label={'Colour ' + (i + 1) + ' ' + value}>
                  <div style={{ background: value }} />
                  <strong>{value}</strong>
                  <span>RGB {c.rgb.join(' ')}</span>
                  <span>
                    HSL {h}° {s}% {l}%
                  </span>
                  <span>
                    {c.sampled
                      ? 'Sampled'
                      : c.coverage === null
                        ? 'Retained'
                        : 'Extracted · ' + pct(c.coverage)}
                  </span>
                  <div className="cc-actions">
                    <button
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(value)
                          say('Copied ' + value)
                        } catch {
                          say('Copy manually · ' + value)
                        }
                      }}
                    >
                      Copy HEX
                    </button>
                    <button
                      aria-pressed={c.locked}
                      onClick={() =>
                        change(colours.map((v, j) => (i === j ? { ...v, locked: !v.locked } : v)))
                      }
                    >
                      {c.locked ? 'Unlock' : 'Lock'}
                    </button>
                    <button
                      disabled={!ready || c.locked}
                      onClick={() => {
                        sample(i)
                        canvas.current?.scrollIntoView({ block: 'center' })
                      }}
                    >
                      Sample
                    </button>
                    <button disabled={!i} onClick={() => swap(i, i - 1)} aria-label="Move earlier">
                      ←
                    </button>
                    <button
                      disabled={i === colours.length - 1}
                      onClick={() => swap(i, i + 1)}
                      aria-label="Move later"
                    >
                      →
                    </button>
                    <button
                      disabled={c.locked || colours.length === 1}
                      onClick={() => change(colours.filter((_, j) => j !== i))}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              )
            })}
          </ol>
          <Measurements data={analysis} />
          <div className="cc-tools">
            <label>
              Palette name{' '}
              <input value={name} maxLength={100} onChange={(e) => rename(e.target.value)} />
            </label>
            <button disabled={busy} onClick={() => void output(true)}>
              {identity ? 'Update palette' : 'Save palette'}
            </button>
            <label>
              Export{' '}
              <select value={format} onChange={(e) => choose(e.target.value as Format)}>
                {formats.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            {format === 'PNG' && (
              <label>
                <input
                  type="checkbox"
                  checked={include}
                  disabled={!ready}
                  onChange={(e) => toggle(e.target.checked)}
                />{' '}
                Include image I have permission to use
              </label>
            )}
            <button disabled={busy} onClick={() => void output(false)}>
              Download {format}
            </button>
          </div>
          {source.upload && <p>Saving keeps a copy of the image in this browser.</p>}
        </>
      )}
      <p role="status">{message}</p>
    </div>
  )
}
