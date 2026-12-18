import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { analyse } from './analysis'
import { journey } from './journey'
import { themes } from './curation'
import { templates, renderPrint, type Print, type Template } from './print'
import type { Annual, ArchiveData } from './annual'
import type { Identity } from './store'
import { Poster } from './Picture'
import { imageBase } from '../films/imageSources'
import { download } from './download'
import './studio.css'

type Props = {
  year: string
  selector: ReactNode
  archive: ArchiveData
  book?: Annual
  pick?: Identity
  template: string
  collection: string | null
}
const annualKinds = ['wrapped', 'films', 'annual-dna']
export default function Artwork(props: Props) {
  const { book, archive, template, collection } = props
  const collections = archive.rows.filter((r) => r.kind === 'collection')
  const [id, select] = useState(collection)
  const show = collections.find((c) => c.key === id) ?? collections[0]
  const [chosen, choose] = useState(template)
  const [reset, restart] = useState(0)
  const [height, size] = useState(1350)
  const kind = Object.hasOwn(templates, chosen) ? (chosen as Template) : 'cinematic-dna'
  const annualDesign = annualKinds.includes(kind)
  const missing =
    kind === 'exhibition' && !show
      ? 'Save a personal exhibition to make its cover.'
      : annualDesign && !book
        ? (props.year ? 'No recorded diary entries for ' + props.year + '. ' : '') +
          'Annual designs require a dated diary entry.'
        : ''
  const { films, meta, diary, mode } = archive
  const lifetime = useMemo(() => analyse(films, diary, meta), [films, diary, meta])
  const passport = useMemo(
    () => (kind === 'passport' ? journey(lifetime.watched, meta, mode) : null),
    [kind, lifetime, meta, mode],
  )
  return (
    <section className="wr-art">
      <p className="wr-label">Cinematheque / Artwork Studio</p>
      <h1>A print for your archive.</h1>
      <div className="wr-templates" role="group" aria-label="Artwork template">
        {(Object.keys(templates) as Template[]).map((k) => (
          <button key={k} aria-pressed={kind === k} onClick={() => choose(k)}>
            <span className="wr-mini" aria-hidden="true" data-template={k}>
              <i />
              <i />
              <i />
            </span>
            {templates[k]}
          </button>
        ))}
      </div>
      <div className="wr-chooser">
        {annualDesign && props.selector}
        {kind === 'exhibition' && show && (
          <label>
            Personal exhibition
            <select value={show?.key} onChange={(e) => select(e.target.value)}>
              {collections.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {!missing && (
          <button
            onClick={() => {
              size(1350)
              restart(reset + 1)
            }}
          >
            Reset to defaults
          </button>
        )}
      </div>
      {missing ? (
        <p role="status">{missing}</p>
      ) : (
        <Composer
          key={[
            kind,
            kind === 'exhibition' ? show?.key : annualDesign ? book?.year : '',
            reset,
          ].join(':')}
          {...props}
          height={height}
          size={size}
          kind={kind}
          exhibition={show}
          lifetime={lifetime}
          passport={passport}
        />
      )}
    </section>
  )
}
function Composer({
  height,
  size,
  kind,
  book,
  archive,
  exhibition,
  lifetime,
  passport,
}: Props & {
  height: number
  size: (height: number) => void
  kind: Template
  exhibition?: import('./store').Collection
  lifetime: ReturnType<typeof analyse>
  passport: ReturnType<typeof journey> | null
}) {
  const annual = annualKinds.includes(kind) ? book : undefined
  const show = kind === 'exhibition' ? exhibition : undefined
  const data = annual?.data ?? lifetime
  const dna = kind.endsWith('dna')
  const { films, meta, rows } = archive
  const all = useMemo(() => new Map(films.map((f) => [f.key, f])), [films])
  const pool = annual?.data.watched ?? lifetime.watched
  const [library, setLibrary] = useState(false)
  const [editing, edit] = useState<number>()
  const [limit, showMore] = useState(16)
  const [query, search] = useState('')
  const picker = useRef<HTMLDialogElement>(null)
  function openFrame(index: number) {
    edit(index)
    search('')
    showMore(16)
    setLibrary(false)
    picker.current?.showModal()
    picker.current?.querySelector('input')?.focus()
  }
  function artwork(f: Identity) {
    const m = meta.get(f.tmdb ?? 0)
    return {
      poster: m?.poster && imageBase(m.poster) ? m.poster : undefined,
      backdrop: m?.backdrop && imageBase(m.backdrop) ? m.backdrop : undefined,
    }
  }
  const profile = rows.find((r) => r.kind === 'profile')
  const [theme, paint] = useState(show?.theme ?? 'classic')
  const [title, rename] = useState(''),
    [subtitle, describe] = useState('')
  const [name, sign] = useState(show?.curator || profile?.name || ''),
    [named, identify] = useState(false)
  const [ratings, rate] = useState(false),
    [dates, date] = useState(false),
    [art, allow] = useState(false)
  const [hidden, hide] = useState<string[]>([])
  type Frame = { key: string; preference?: 'poster' | 'wide' }
  const [frames, select] = useState<(Frame | null)[]>([null, null, null, null])
  function swap(i: number, j: number) {
    const next = [...frames]
    next[i] = frames[j] ?? null
    next[j] = frames[i] ?? null
    select(next)
  }
  function replace(i: number, frame: Frame | null) {
    select(frames.map((old, index) => (index === i ? frame : old)))
  }
  const [plain, fallback] = useState(false),
    [attempt, retry] = useState(0)
  const [note, notify] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const [prepared, ready] = useState<{ spec: Print; file: File; plain: boolean; attempt: number }>()
  const exporting = useRef(false)
  const [busy, setBusy] = useState(false)
  const [problem, fail] = useState('')
  const [phase, setPhase] = useState('Preparing preview…')
  const [proof, setProof] = useState<{
    spec: Print
    plain: boolean
    attempt: number
    warnings: string[]
    included: number
    center: number
  }>()
  const eligible = !!show || kind === 'films' || kind === 'wrapped'
  const selected = useMemo(
    () => frames.filter((frame): frame is Frame => !!frame && all.has(frame.key)),
    [frames, all],
  )
  const needsFilm = kind === 'films' && !selected.length
  const results =
    editing === undefined
      ? []
      : (library ? lifetime.watched : pool).filter((f) =>
          [f.title, f.year, meta.get(f.tmdb ?? 0)?.original]
            .join(' ')
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        )
  const hasRatings =
    kind === 'wrapped'
      ? !!annual?.rated
      : dna &&
        data
          .ranked('Genres')
          .slice(0, 12)
          .some(([, g]) => g.ratings.length >= 3)
  const includeRatings = hasRatings && ratings
  const stats = useMemo<Print['stats']>(
    () =>
      passport
        ? [
            ['Unique films', passport.known + ' / ' + passport.total],
            ...(
              [passport.shows, passport.directors, passport.history, passport.places] as const
            ).map(
              (group, i) =>
                [
                  ['Exhibitions', 'Director sets', 'Eras', 'Galleries'][i]!,
                  group.filter((g) => g.complete).length + ' / ' + group.length,
                ] as const,
            ),
          ]
        : show
          ? [
              ['Selected films', String(show.items.length)],
              ...(show.chapters?.length
                ? [['Chapters', String(show.chapters.length)] as const]
                : []),
            ]
          : kind === 'wrapped' && annual
            ? annual.stats.map(([k, v]) =>
                k === 'Rated entries'
                  ? (['Rated films', String(annual.rated)] as const)
                  : k === 'Mean rating'
                    ? (['Diary mean', v] as const)
                    : ([k, v] as const),
              )
            : kind === 'films' || !data.watched.length
              ? []
              : [
                  ['Unique films', String(data.watched.length)],
                  ['Known countries', String(data.ranked('Production countries').length || '—')],
                  ['Known genres', String(data.ranked('Genres').length || '—')],
                ],
    [passport, show, kind, annual, data],
  )
  const visible = useMemo(
    () =>
      stats.filter(([label]) => includeRatings || !['Diary mean', 'Rated films'].includes(label)),
    [stats, includeRatings],
  )
  const main = show
    ? show.title.trim() || 'Untitled exhibition'
    : dna
      ? (data.affinities[0]?.name ?? 'A portrait in progress')
      : passport
        ? 'Your Museum Passport'
        : kind === 'films'
          ? 'Films of the Year'
          : 'A year in cinema'
  const subtitleDefault = show
    ? show.subtitle || ''
    : passport
      ? passport.unresolved
        ? 'Confirmed visits · some matches unresolved'
        : 'Confirmed films and completed collections'
      : dna
        ? data
            .ranked('Genres')
            .slice(0, 3)
            .map(([n]) => n)
            .join(' · ')
        : kind === 'films'
          ? 'A selection from the viewing diary'
          : ''
  const edition = annual
    ? annual.year +
      (annual.ytd ? '  /  YEAR TO DATE' : '  /  DIARY') +
      (dates ? '  ·  ' + annual.first.date + ' — ' + annual.latest.date : '')
    : show
      ? 'PRIVATE EXHIBITION'
      : passport
        ? 'CONFIRMED VISITS'
        : 'LIFETIME COLLECTION'
  const spec = useMemo<Print>(
    () => ({
      kind,
      title: title.trim() || main,
      subtitle: subtitle.trim() || subtitleDefault,
      edition,
      height,
      theme,
      ratings: includeRatings,
      art: eligible && art && selected.length > 0,
      name: named ? name.trim() : '',
      data: dna ? data : undefined,
      stats: visible.filter(([k]) => !hidden.includes(k)),
      images: eligible
        ? selected.flatMap(({ key, preference }) => {
            const f = all.get(key)
            if (!f) return []
            const { poster, backdrop } = artwork(f)
            const wide =
              !!backdrop &&
              (!poster || preference === 'wide' || (!preference && show?.coverType === 'backdrop'))
            return [
              {
                title: f.title,
                path: wide ? backdrop : poster,
                alternate: wide ? poster : backdrop,
                wide,
                explicit: !!preference,
              },
            ]
          })
        : [],
    }),
    [
      kind,
      title,
      main,
      subtitle,
      subtitleDefault,
      edition,
      height,
      theme,
      includeRatings,
      eligible,
      art,
      named,
      name,
      dna,
      data,
      hidden,
      all,
      meta,
      show,
      selected,
      visible,
    ],
  )
  const preview =
    proof?.spec === spec && proof.plain === plain && proof.attempt === attempt ? proof : undefined
  const warnings = preview?.warnings ?? []
  const file =
    prepared?.spec === spec && prepared.plain === plain && prepared.attempt === attempt
      ? prepared.file
      : undefined
  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    fail('')
    setProof(undefined)
    setPhase('Preparing fonts…')
    ready(undefined)
    notify('')
    let timeout: ReturnType<typeof setTimeout> | undefined
    const timer = setTimeout(async () => {
      const target = canvas.current
      if (!target) return
      let encoding = false
      timeout = setTimeout(() => {
        if (signal.aborted) return
        controller.abort()
        fail(
          encoding
            ? 'PNG generation timed out.'
            : 'Rendering timed out. Retry rendering or use device fonts.',
        )
      }, 20000)
      try {
        const result = await renderPrint(target, spec, signal, plain, setPhase)
        signal.throwIfAborted()
        setProof({ spec, plain, attempt, ...result })
        if (needsFilm) {
          setPhase('Select a film to enable PNG export.')
          return
        }
        encoding = true
        setPhase('Preview ready · Generating PNG…')
        const blob = await new Promise<Blob | null>((resolve) =>
          target.toBlob(resolve, 'image/png'),
        )
        if (!blob?.size || blob.type !== 'image/png')
          throw Error('The browser returned no valid PNG.')
        if (!signal.aborted)
          ready({
            spec,
            file: new File(
              [blob],
              'cinematheque-' + kind + (annual ? '-' + annual.year : '') + '.png',
              { type: 'image/png' },
            ),
            plain,
            attempt,
          })
      } catch (error) {
        if (!signal.aborted) {
          controller.abort()
          const message =
            error instanceof DOMException && error.name === 'SecurityError'
              ? 'Canvas security blocked cross-origin artwork.'
              : error instanceof Error
                ? error.message
                : 'Unknown browser error.'
          fail((encoding ? 'PNG generation failed. ' : 'Rendering failed. ') + message)
        }
      } finally {
        clearTimeout(timeout)
      }
    }, 200)
    return () => {
      clearTimeout(timer)
      clearTimeout(timeout)
      controller.abort()
    }
  }, [spec, plain, attempt, annual, kind, needsFilm])
  async function send(share: boolean) {
    if (!file || exporting.current) return
    exporting.current = true
    setBusy(true)
    notify('')
    try {
      if (share) await navigator.share({ files: [file], title: spec.title })
      else {
        download(file, file.name)
        await new Promise((resolve) => setTimeout(resolve, 600))
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        notify(
          share
            ? 'Could not share. Download the PNG instead.'
            : 'Download failed. Allow downloads and try again.',
        )
    } finally {
      exporting.current = false
      setBusy(false)
    }
  }
  const caption = [spec.title, spec.edition, 'Cinematheque'].join(' · ')
  const canShare = useMemo(() => {
    try {
      return (
        !!file && typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })
      )
    } catch {
      return false
    }
  }, [file])
  return (
    <div className="wr-composer">
      <aside className="cur wr-proof" aria-label="Artwork preview and export">
        <div
          className="wr-mount"
          aria-busy={!preview && !problem}
          style={{
            aspectRatio: '1080 / ' + height,
            width: 'min(100%, ' + (58 * 1080) / height + 'svh, ' + (48 * 1080) / height + 'rem)',
          }}
        >
          <canvas
            width={1080}
            height={height}
            role="img"
            ref={canvas}
            data-theme={theme}
            style={{ aspectRatio: '1080/' + height, visibility: preview ? 'visible' : 'hidden' }}
            aria-label={[
              spec.title,
              spec.subtitle,
              spec.edition,
              spec.name,
              ...spec.images.map((i) => i.title),
              ...spec.stats.map((r) => r.join(' ')),
            ].join('. ')}
          />
          {needsFilm && preview && (
            <button
              className="wr-empty"
              data-theme={theme}
              style={{ top: preview.center + '%' }}
              onClick={() => openFrame(0)}
            >
              ＋ Select a film
            </button>
          )}
          {!preview && <span>{problem || phase}</span>}
        </div>
        <p role="status">
          {problem ||
            (file
              ? 'Preview ready · PNG ready · 1080 × ' +
                height +
                (spec.art
                  ? ' · ' + (preview?.included ?? 0) + ' of ' + spec.images.length + ' TMDB images'
                  : eligible
                    ? ' · Typography only'
                    : '')
              : phase)}
        </p>
        {warnings.length > 0 && (
          <div role="status">
            {warnings.map((warning, i) => (
              <p key={i}>{warning}</p>
            ))}
            <p>Change the film selection or retry its artwork.</p>
          </div>
        )}
        {(problem || warnings.length > 0) && spec.art && (
          <button onClick={() => allow(false)}>Use typography only</button>
        )}
        {(problem || warnings.length > 0) && (
          <button onClick={() => retry(attempt + 1)}>Retry rendering</button>
        )}
        {((problem && !preview) || plain) && (
          <label>
            <input type="checkbox" checked={plain} onChange={(e) => fallback(e.target.checked)} />{' '}
            Use device fonts
          </label>
        )}
        <div className="wr-actions">
          <button disabled={!file || busy} onClick={() => void send(false)}>
            Download PNG
          </button>
          {canShare && (
            <button disabled={busy} onClick={() => void send(true)}>
              Share PNG
            </button>
          )}
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(caption)
                notify('Caption copied.')
              } catch {
                notify(caption)
              }
            }}
          >
            Copy caption
          </button>
        </div>
        <small role="status">{note}</small>
        {dna && data.watched.length > 0 && (
          <details>
            <summary>Read the fingerprint</summary>
            {['Genres', 'Directors', 'Release decade', 'Production countries'].map((k) => (
              <p key={k}>
                {k} ·{' '}
                {data
                  .ranked(k)
                  .slice(0, 12)
                  .map(([n, g]) => n + ' (' + g.count + ')')
                  .join(', ') || 'No known credits'}
              </p>
            ))}
          </details>
        )}
      </aside>
      <div className="wr-tools">
        <fieldset>
          <legend>Format and finish</legend>
          <label>
            Format
            <select value={height} onChange={(e) => size(Number(e.target.value))}>
              {[1080, 1350, 1920].map((n, i) => (
                <option key={n} value={n}>
                  {['Square', 'Portrait', 'Story'][i]} · 1080 × {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Visual theme
            <select value={theme} onChange={(e) => paint(e.target.value as typeof theme)}>
              {Object.entries(themes).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
        <fieldset>
          <legend>Typography</legend>
          <label>
            Title
            <input
              maxLength={72}
              value={title}
              placeholder={main}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <label>
            Subtitle
            <input
              maxLength={90}
              value={subtitle}
              placeholder={subtitleDefault}
              onChange={(e) => describe(e.target.value)}
            />
          </label>
        </fieldset>
        {eligible && (
          <fieldset>
            <legend>Film composition</legend>
            {frames.map((frame, i) => {
              const f = frame && all.get(frame.key)
              if (!f || !frame)
                return (
                  <button
                    key={i}
                    className="wr-empty"
                    aria-label={'Select a film for frame ' + (i + 1)}
                    onClick={() => openFrame(i)}
                  >
                    ＋ Select a film
                  </button>
                )
              const { poster, backdrop } = artwork(f)
              return (
                <div className="wr-slot" key={i}>
                  <strong>
                    Frame {i + 1} · {f.title}
                  </strong>
                  <div className="cur-actions">
                    <button onClick={() => openFrame(i)}>Replace</button>
                    <button onClick={() => replace(i, null)}>Remove</button>
                    {i > 0 && <button onClick={() => swap(i, i - 1)}>Move earlier</button>}
                    {i < frames.length - 1 && (
                      <button onClick={() => swap(i, i + 1)}>Move later</button>
                    )}
                  </div>
                  {(poster || backdrop) && (
                    <label>
                      Artwork for {f.title}
                      <select
                        value={
                          poster && backdrop
                            ? (frame.preference ?? 'auto')
                            : poster
                              ? 'poster'
                              : 'wide'
                        }
                        onChange={(e) =>
                          replace(i, {
                            ...frame,
                            preference:
                              e.target.value === 'wide'
                                ? 'wide'
                                : e.target.value === 'poster'
                                  ? 'poster'
                                  : undefined,
                          })
                        }
                      >
                        {poster && backdrop && (
                          <option value="auto">
                            Automatic · {show?.coverType === 'backdrop' ? 'Backdrop' : 'Poster'}
                          </option>
                        )}
                        {poster && <option value="poster">Poster</option>}
                        {backdrop && <option value="wide">Cinematic backdrop</option>}
                      </select>
                    </label>
                  )}
                </div>
              )
            })}
            <dialog
              className="shelf-dialog wr-picker"
              aria-label="Select a film"
              ref={picker}
              onClose={() => edit(undefined)}
            >
              <div>
                <button onClick={() => picker.current?.close()}>Close</button>
                <label>
                  Search films
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => {
                      showMore(16)
                      search(e.target.value)
                    }}
                  />
                </label>
                {annual && (
                  <label>
                    <input
                      type="checkbox"
                      checked={library}
                      onChange={(e) => {
                        showMore(16)
                        setLibrary(e.target.checked)
                      }}
                    />{' '}
                    Search entire Library instead of {annual.year}
                  </label>
                )}
                {!results.length && <p>No matching films.</p>}
                {results.slice(0, limit).map((f) => {
                  const taken = selected.some(
                    (frame) =>
                      frame.key === f.key || (!!f.tmdb && all.get(frame.key)?.tmdb === f.tmdb),
                  )
                  return (
                    <button
                      key={f.key}
                      className="cur-result"
                      disabled={taken}
                      onClick={() => {
                        if (editing === undefined || taken) return
                        replace(editing, { key: f.key })
                        picker.current?.close()
                      }}
                    >
                      <Poster film={f} m={meta.get(f.tmdb ?? 0)} list />
                      <span>
                        {f.title}
                        <small>{f.year ?? 'Year unknown'}</small>
                      </span>
                      <small>{taken ? 'Selected' : 'Select'}</small>
                    </button>
                  )
                })}
                {results.length > limit && (
                  <button onClick={() => showMore(limit + 16)}>Show more films</button>
                )}
              </div>
            </dialog>
            {selected.length > 0 && (
              <>
                <label>
                  <input type="checkbox" checked={art} onChange={(e) => allow(e.target.checked)} />{' '}
                  Include TMDB images I have permission to use
                </label>
                <small>
                  Film artwork belongs to its rights holders. Choose the typographic version for
                  sharing unless you have permission.
                </small>
              </>
            )}
          </fieldset>
        )}
        <fieldset>
          <legend>Personal details</legend>
          <label>
            <input type="checkbox" checked={named} onChange={(e) => identify(e.target.checked)} />{' '}
            Include name
          </label>
          {named && (
            <label>
              Display name
              <input maxLength={50} value={name} onChange={(e) => sign(e.target.value)} />
            </label>
          )}
          {annual && (
            <label>
              <input type="checkbox" checked={dates} onChange={(e) => date(e.target.checked)} />{' '}
              Include diary date range
            </label>
          )}
          {hasRatings && (
            <label>
              <input type="checkbox" checked={ratings} onChange={(e) => rate(e.target.checked)} />
              {dna ? ' Include rating detail in fingerprint' : ' Include diary rating statistics'}
            </label>
          )}
        </fieldset>
        {!!visible.length && (
          <fieldset>
            <legend>Printed statistics</legend>
            {visible.map(([label, value]) => (
              <label key={label}>
                <input
                  type="checkbox"
                  checked={!hidden.includes(label)}
                  onChange={(e) =>
                    hide(e.target.checked ? hidden.filter((k) => k !== label) : [...hidden, label])
                  }
                />{' '}
                {label} · {value}
              </label>
            ))}
          </fieldset>
        )}
        {dna && (
          <small>
            {data.watched.length
              ? 'Based on available credits for ' +
                data.watched.length +
                ' watched films. Missing credits can change the pattern.'
              : 'Mark films as watched to begin the fingerprint.'}
          </small>
        )}
        {kind === 'wrapped' && annual && (
          <small>
            Runtime covers {data.knownViewings} of {data.entries.length} viewings.{' '}
            {annual.rated
              ? 'The diary mean uses rated entries, including repeats.'
              : 'No diary ratings this year.'}
          </small>
        )}
        {passport && passport.unresolved > 0 && (
          <small>Progress is a minimum while matches are unresolved.</small>
        )}
      </div>
    </div>
  )
}
