import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useRequest } from '../../data/films'
import type { Catalogue, Film, FilmImages, Results, Status } from '../../types/films'
import { Artwork } from '../films/Parts'
import { imageBase } from '../films/imageSources'
import { library, type Palette, type Source } from '../colour/library'
import { hex } from '../colour/palette'
import { local } from './assets'
import { presets, text, type Item, type Preset } from './board'
export function Library({
  imagesOnly = false,
  add,
  place,
  replace,
  ink,
  tint,
}: {
  imagesOnly?: boolean
  add: (item: Item) => void
  place: (source: Source) => void
  replace: boolean
  ink: string
  tint: (colour: string) => void
}) {
  const [draft, type] = useState('')
  const [query, search] = useState('')
  const [page, turn] = useState(1)
  const [id, choose] = useState<number>()
  const [palettes, set] = useState<Palette[]>([])
  const [message, say] = useState('')
  const [preset, style] = useState<Preset>('Title')
  const controller = useRef<AbortController | null>(null)
  const destination = useRef(place)
  useEffect(() => {
    destination.current = place
  }, [place])
  const status = useRequest<Status>('status')
  const mode = status.data?.mode
  const meta = useRequest<Catalogue>(query ? 'catalogue' : null)
  const results = useRequest<Results>(
    query ? 'films?query=' + encodeURIComponent(query) + '&page=' + page : null,
  )
  const detail = useRequest<Film>(id ? 'films/' + id : null)
  const more = useRequest<FilmImages>(id && mode === 'live' ? 'films/' + id + '/images' : null)
  const film = detail.data
  useEffect(() => {
    let active = true
    if (!imagesOnly)
      library()
        .then((items) => {
          if (active) set(items)
        })
        .catch(() => {
          if (active) say('Saved palettes unavailable.')
        })
    return () => {
      active = false
      controller.current?.abort()
    }
  }, [imagesOnly])
  async function upload(file: File) {
    controller.current?.abort()
    const request = new AbortController()
    controller.current = request
    say('Preparing local image…')
    try {
      const source = await local(file, request.signal)
      if (!request.signal.aborted) {
        destination.current(source)
        say('')
      }
    } catch (e) {
      if (!request.signal.aborted)
        say(e instanceof Error ? e.message : 'Unable to open this image.')
    }
  }
  return (
    <>
      <details open>
        <summary>{replace ? 'Replace image' : 'Images'}</summary>
        <label className="mb-upload">
          Open local image
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void upload(file)
            }}
          />
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            choose(undefined)
            turn(1)
            search(draft.trim())
          }}
        >
          <input
            type="search"
            maxLength={100}
            placeholder="Search films"
            aria-label="Film title"
            value={draft}
            onChange={(e) => {
              type(e.target.value)
              choose(undefined)
              search('')
            }}
          />
          <button disabled={!draft.trim()}>Find</button>
        </form>
        {query && !id && (
          <div className="mb-search">
            {results.data?.films.map((f) => (
              <button key={f.id} onClick={() => choose(f.id)}>
                {mode && meta.data && <Artwork film={f} collection={{ mode, meta: meta.data }} />}
                <span>
                  {f.title} · {f.year}
                </span>
              </button>
            ))}
            {page > 1 && <button onClick={() => turn(page - 1)}>Previous</button>}
            {page < (results.data?.pages ?? 0) && (
              <button onClick={() => turn(page + 1)}>Next</button>
            )}
            <p role="status">
              {results.error ??
                (!results.data ? 'Searching…' : !results.data.total ? 'No matching films.' : '')}
            </p>
          </div>
        )}
        {id && (
          <>
            <button onClick={() => choose(undefined)}>← Results</button>
            <p role="status">
              {detail.error ?? status.error ?? (film ? film.title : 'Opening film…')}
            </p>
            {more.error && <p>Alternative images unavailable.</p>}
            {film && mode && (
              <div className="mb-pictures">
                {(['backdrop', 'poster'] as const).map((kind) => {
                  const paths = [
                    ...new Set([
                      film[kind]?.path,
                      ...(more.data?.[kind === 'poster' ? 'posters' : 'backdrops'] ?? []).map(
                        (v) => v.path,
                      ),
                    ]),
                  ].filter((p): p is string => !!p)
                  return paths.length ? (
                    paths.map((path, i) => {
                      const base = imageBase(path)
                      return (
                        <button
                          key={path}
                          onClick={() =>
                            place({
                              mode,
                              kind,
                              path,
                              film: { id: film.id, title: film.title, year: film.year },
                            })
                          }
                        >
                          {base && (
                            <img
                              loading="lazy"
                              alt=""
                              src={base + (kind === 'poster' ? 'w185' : 'w300') + path}
                            />
                          )}
                          {replace ? 'Replace with' : 'Add'} {kind} {i + 1}
                        </button>
                      )
                    })
                  ) : (
                    <p key={kind}>No {kind} available.</p>
                  )
                })}
              </div>
            )}
          </>
        )}
        <p role="status">{message}</p>
      </details>
      {!imagesOnly && (
        <>
          {' '}
          <details>
            <summary>Type & lines</summary>
            <label>
              Style
              <select value={preset} onChange={(e) => style(e.target.value as Preset)}>
                {Object.keys(presets).map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <button onClick={() => add(text(preset, preset, ink))}>Add text</button>
            <button onClick={() => add({ kind: 'Divider', ink })}>Add divider</button>
          </details>
          <details>
            <summary>Colour library</summary>
            <Link to="/colour">The Colour of Cinema ↗</Link>
            <label>
              Working colour
              <input type="color" value={ink} onChange={(e) => tint(e.target.value)} />
            </label>
            <button onClick={() => add({ kind: 'Palette', values: [ink] })}>Add swatch</button>
            {palettes.map((p) => (
              <div key={p.key}>
                <button
                  onClick={() =>
                    add({
                      kind: 'Palette',
                      reference: p.key,
                      values: p.colours.map((c) => hex(c.rgb)),
                    })
                  }
                >
                  Add {p.name}
                </button>
                <div className="mb-chips">
                  {p.colours.map((c, i) => (
                    <button
                      key={i}
                      style={{ background: hex(c.rgb) }}
                      aria-label={'Use ' + hex(c.rgb)}
                      onClick={() => tint(hex(c.rgb))}
                    />
                  ))}
                </div>
              </div>
            ))}
          </details>
        </>
      )}
    </>
  )
}
