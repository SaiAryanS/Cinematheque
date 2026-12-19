import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useRequest } from '../../data/films'
import type { Catalogue, Film, FilmImages, Mode, Results, Status } from '../../types/films'
import { Label } from '../../shared/ui/Primitives'
import { Attribution } from '../../shared/ui/Attribution'
import { Artwork } from '../films/Parts'
import { imageBase } from '../films/imageSources'
import exhibition from '../museum/exhibitions/films.json'
import atlas from '../atlas/films.json'
import timeline from '../timeline/films.json'
import { Editor } from './Editor'
import { library, keyForPalette, type Palette, type Source } from './library'
import { hex } from './palette'
import '../films/archive.css'
import './colour.css'

const frame = exhibition['beyond-the-frame']
const studies = [
  [
    frame.hotel,
    'Pastel Architecture',
    'Follow a pale wall to the darker line of a doorway. How much of the hotel’s shape can you read from colour alone?',
  ],
  [
    frame.mood,
    'The Colours of Longing',
    'Look for a colour that returns in a dress, a curtain or a passage of light. Imagine it as a refrain between two people.',
  ],
  [
    frame.featured,
    'Atmospheric Isolation',
    'Compare the space occupied by a figure with the field of colour around it. Where does the eye find shelter?',
  ],
  [
    frame.pi,
    'Colour and Wonder',
    'Look for a reflection. A single change in brightness can turn an apparently continuous sky into water.',
  ],
  [
    frame.fitoor,
    'The Temperature of Desire',
    'Let your eye move between a warm detail and the cooler space beyond it. Notice how that journey changes the apparent distance.',
  ],
  [
    frame.lootera,
    'Muted Nostalgia',
    'Look among the quieter tones for a small patch of intensity. What part of the image would you remember without it?',
  ],
  [
    atlas[894803],
    'Romantic Warmth',
    'Compare a face with the light that surrounds it. Notice how warmth can draw two separate parts of a composition together.',
  ],
  [
    frame.closing,
    'Colour as Spectacle',
    'Treat the largest blocks of colour as scenery. Now find the smallest detail that changes the scale of the view.',
  ],
] as const
type Write = (p: Palette) => Promise<boolean>
function Gallery({ id, mode, write }: { id: number; mode: Mode; write: Write }) {
  const detail = useRequest<Film>('films/' + id)
  const more = useRequest<FilmImages>(mode === 'live' ? 'films/' + id + '/images' : null)
  const [choice, select] = useState<Source>()
  const study = mode === 'live' && studies.find(([film]) => film.id === id)
  const film = detail.data
  const cached = mode === 'live' && id === frame.hotel.id ? timeline[120467] : undefined
  const title = film?.title ?? cached?.title
  const year = film?.year ?? cached?.year ?? null
  const backdrops = [
    ...new Set([
      film?.backdrop?.path ?? cached?.backdrop,
      ...(more.data?.backdrops ?? []).map((x) => x.path),
    ]),
  ].filter((v): v is string => !!v)
  const posters = [
    ...new Set([
      film?.poster?.path ?? cached?.poster,
      ...(more.data?.posters ?? []).map((x) => x.path),
    ]),
  ].filter((v): v is string => !!v)
  if (!title)
    return detail.error ? (
      <p role="alert">
        {detail.error} <button onClick={detail.retry}>Retry</button>
      </p>
    ) : (
      <p role="status">Opening film…</p>
    )
  const source = (path: string, kind: Source['kind']): Source => ({
    film: { id, title, year },
    mode,
    path,
    kind,
  })
  const current =
    choice ??
    (backdrops[0]
      ? source(backdrops[0], 'backdrop')
      : posters[0]
        ? source(posters[0], 'poster')
        : undefined)
  return (
    <>
      <div className="cc-caption">
        <h2>
          <Link to={'/films/' + id}>{title}</Link> <small>{year}</small>
        </h2>
        {study && (
          <div>
            <Label>Curatorial study · {study[1]}</Label>
            <p>{study[2]}</p>
          </div>
        )}
      </div>
      {mode === 'fixture' && <p>Fixture mode · Illustrative museum artwork</p>}
      {(detail.error || more.error) && (
        <p role="status">
          Some film imagery is unavailable.{' '}
          <button
            onClick={() => {
              if (detail.error) detail.retry()
              if (more.error) more.retry()
            }}
          >
            Retry
          </button>
        </p>
      )}
      <div className="cc-options" aria-label="Image selection" role="group">
        {(['backdrop', 'poster'] as const).map((kind) =>
          (kind === 'poster' ? posters : backdrops).map((path, i) => {
            const base = imageBase(path)
            return (
              <button
                key={kind + path}
                aria-pressed={current?.path === path && current.kind === kind}
                onClick={() => {
                  select(source(path, kind))
                }}
              >
                {mode === 'live' && base && (
                  <img
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.hidden = true
                    }}
                    alt=""
                    src={base + (kind === 'poster' ? 'w92' : 'w300') + path}
                  />
                )}
                {kind} {i + 1}
              </button>
            )
          }),
        )}
      </div>
      {current ? (
        <Editor key={current.kind + current.path} source={current} write={write} />
      ) : (
        <p role="status">
          {mode === 'live' && !more.data && !more.error
            ? 'Looking for artwork…'
            : 'No readable images for this film. Choose another film or open a local image.'}
        </p>
      )}
    </>
  )
}

export default function Colour() {
  const [params, navigate] = useSearchParams()
  const raw = params.get('film')
  const id =
    raw && /^[1-9]\d{0,9}$/.test(raw) && Number(raw) <= 2147483647 ? Number(raw) : frame.hotel.id
  const status = useRequest<Status>('status')
  const mode = status.data?.mode
  const meta = useRequest<Catalogue>('catalogue')
  const [draft, type] = useState('')
  const [query, search] = useState('')
  const [page, turn] = useState(1)
  const result = useRequest<Results>(
    query ? 'films?query=' + encodeURIComponent(query) + '&page=' + page : null,
  )
  const [local, open] = useState<{ source: Source; saved?: Palette; key: string }>()
  const [shelf, list] = useState<Palette[]>([])
  const [notice, say] = useState('')
  const [uploadError, report] = useState('')
  const gallery = useRef<HTMLElement>(null)
  useEffect(() => {
    let active = true
    void library()
      .then((p) => {
        if (active) list(p)
      })
      .catch(() => {
        if (active) say('Local palette storage is unavailable.')
      })
    return () => {
      active = false
    }
  }, [])
  async function write(action: Palette | string) {
    try {
      list(await library(action))
      say(typeof action === 'string' ? 'Palette deleted.' : 'Saved locally.')
      if (typeof action === 'string' && action === local?.saved?.key) open(undefined)
      return true
    } catch {
      say('Could not update local storage.')
      return false
    }
  }
  function reveal() {
    search('')
    type('')
    report('')
    requestAnimationFrame(() => {
      gallery.current?.focus({ preventScroll: true })
      gallery.current?.scrollIntoView({ block: 'start' })
    })
  }
  function visit(n: number) {
    open(undefined)
    navigate({ film: String(n) })
    reveal()
  }
  return (
    <article className="cc">
      <title>The Colour of Cinema — Cinematheque</title>
      <div className="folio">
        <Label>Collection 05 · Colour studies</Label>
        <Link to="/lobby">Grand Lobby ↗</Link>
      </div>
      <header>
        <h1>
          The Colour of <em>Cinema.</em>
        </h1>
        <p>Every frame has a language of its own.</p>
      </header>
      <div className="cc-tools">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            turn(1)
            search(draft.trim())
          }}
        >
          <input
            type="search"
            aria-label="Film title"
            placeholder="Search the Film Archive"
            maxLength={100}
            value={draft}
            onChange={(e) => {
              type(e.target.value)
              search('')
            }}
          />
          <button disabled={!draft.trim()}>Find ↗</button>
        </form>
        <label className="cc-upload">
          Open local image
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              if (
                !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) ||
                file.size > 20 * 1024 * 1024
              ) {
                report('Choose a JPEG, PNG, WebP or AVIF up to 20 MB.')
                return
              }
              open({
                key: keyForPalette(),
                source: { kind: 'upload', upload: file, path: file.name },
              })
              reveal()
            }}
          />
        </label>
        <Link to="/theatre">Compare colour across crops · Aspect Ratio Theatre ↗</Link>
        <Link to="/colour/moodboards">Cinematic Moodboards ↗</Link>
        <a href="#studies">Colour studies ↓</a>
        <a href="#palettes">Saved palettes ({shelf.length}) ↓</a>
      </div>
      {uploadError && <p role="alert">{uploadError}</p>}
      {query && (
        <div>
          <p role="status">
            {result.error ?? (result.data ? result.data.total + ' results' : 'Searching…')}
          </p>
          {result.error && <button onClick={result.retry}>Retry search</button>}
          <div className="cc-results">
            {result.data?.films.map((f) => (
              <button key={f.id} onClick={() => visit(f.id)}>
                {mode && meta.data && <Artwork film={f} collection={{ mode, meta: meta.data }} />}
                <span>
                  {f.title} {f.year}
                </span>
              </button>
            ))}
          </div>
          <div className="cc-actions">
            {page > 1 && <button onClick={() => turn(page - 1)}>Previous page</button>}
            {page < (result.data?.pages ?? 0) && (
              <button onClick={() => turn(page + 1)}>Next page</button>
            )}
            <button onClick={() => search('')}>Close results</button>
          </div>
        </div>
      )}
      <section
        ref={gallery}
        className="cc-gallery paper"
        tabIndex={-1}
        aria-label="Palette explorer"
      >
        {local ? (
          <>
            <div className="cc-caption">
              <h2>{local.source.film?.title ?? local.source.path}</h2>
              <button onClick={() => open(undefined)}>Return to film</button>
            </div>
            <Editor key={local.key} source={local.source} saved={local.saved} write={write} />
          </>
        ) : mode ? (
          <Gallery
            key={mode + (raw || mode === 'live' ? id : 1)}
            id={raw || mode === 'live' ? id : 1}
            mode={mode}
            write={write}
          />
        ) : status.error ? (
          <p role="alert">
            {status.error} <button onClick={status.retry}>Retry</button> or open a local image.
          </p>
        ) : (
          <p role="status">Opening the catalogue…</p>
        )}
      </section>
      <section id="studies" tabIndex={-1}>
        <Label>Eight readings</Label>
        <h2>Colour studies</h2>
        <div className="cc-studies">
          {studies.map(([f, title, text], i) => (
            <article key={f.id}>
              <Label>
                0{i + 1} · {f.title}
              </Label>
              <h3>
                <button onClick={() => visit(f.id)}>{title} ↗</button>
              </h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="palettes" tabIndex={-1}>
        <Label>On this device</Label>
        <h2>Saved palettes</h2>
        <p role="status">{notice}</p>
        {!shelf.length && <p>Save a study to return to its colours here.</p>}
        {shelf.map((p) => (
          <article className="cc-entry" key={p.key}>
            <div className="cc-band" aria-hidden="true">
              {p.colours.map((c, i) => (
                <span key={i} style={{ background: hex(c.rgb), flex: 1 }} />
              ))}
            </div>
            <div>
              <h3>{p.name}</h3>
              <p>
                {p.source.film?.title ?? 'Local image'} · {new Date(p.updated).toLocaleDateString()}
              </p>
            </div>
            <div className="cc-actions">
              <button
                onClick={() => {
                  open({ key: keyForPalette(), source: p.source, saved: p })
                  reveal()
                }}
              >
                Open & edit
              </button>
              <Link to={'/studio?palette=' + encodeURIComponent(p.key)}>Create artwork ↗</Link>
              <button
                onClick={() => {
                  const name = window.prompt('Palette name', p.name)?.trim()
                  if (name) void write({ ...p, name: name.slice(0, 100), updated: Date.now() })
                }}
              >
                Rename
              </button>
              <button
                onClick={() => {
                  const now = Date.now()
                  void write({
                    ...p,
                    key: keyForPalette(),
                    name: p.name + ' · Copy',
                    created: now,
                    updated: now,
                  })
                }}
              >
                Duplicate
              </button>
              <button
                onClick={() => {
                  if (window.confirm('Delete “' + p.name + '” from this device?')) void write(p.key)
                }}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </section>
      <Attribution credits />
    </article>
  )
}
